// One coarse model of the whole world, 48 x 32 km, laid out like src/world/atlas.js:   node tools/build-world.mjs
// The five squares come from the lands' own files. What lies between and around them is the real country around the measured places, faded into one another, with a coast
// where COAST wants one; New Meridian's banks are made from pieces of Carillon's hills. The country around the lands is fetched once, with the numbers of raw/land/<id>/from.json:
//   node tools/fetch-land.mjs <id>_wide <lat> <lon> 32 <turn> 13 13     (RAW=<folder>: where the raw material is, if not in raw/)
// -> assets/world.webp   the chart for the giant map, in the colours of the lands' charts (LandMap)
import fs from 'node:fs';
import zlib from 'node:zlib';
import sharp from 'sharp';
import { PLACE, SIDE, W, H, toLand } from '../src/world/atlas.js';
import { GEO, NH, NC, NM, NW, SEA } from '../src/world/lands/geo.js';
import { makePlan, onLand, terrain, PARK, LAKE } from '../src/world/plan.js';

const R = 15.625, NX = W / R, NZ = H / R, N = NX * NZ, RAW = process.env.RAW ?? 'raw'; // metres per point, and how many points
const WIDE = 9000, WS = SIDE + 2 * WIDE, WN = 2048, WH = 1536; // the country around a land: how far it reaches beyond the square, points of its picture and of its heights
const LANDS = ['carillon', 'valdorne', 'hanlu', 'ravipura'];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const mod = (v, m) => ((v % m) + m) % m;

// ---- where there may be land. Kilometres in the world; a polygon may hang over the edge, the world is round
const COAST = {
  main: [
    // Valdorne, the ground between it, Hanlu and Ravipura, and New Meridian's west bank
    [[23.2, -1.2], [24.6, -1.5], [27, -1.3], [30, -1.6], [31.3, -2.6], [31, -4], [36, -4], [46, -2.6], [47.6, -3.4], [47.2, -1.9], [45.7, -1.1], [44.2, -.7], [42.9, .2], [42.3, 1.6], [42.2, 3.4], [41.6, 5], [42.1, 6.6], [43, 7.8],
      [42.8, 9.4], [42.4, 10.6], [43, 12], [43.6, 13.2], [44.6, 13.9], [46, 14.5], [48.6, 14.9], [50.2, 15.6], [51.1, 16.9], [51.75, 18.6], [51.9, 21], [51.88, 24.2], [51.7, 27], [51.1, 28.6], [49.7, 29.7], [47.8, 30.2],
      [47.2, 31], [40, 31], [30, 28], [29.3, 22], [29.6, 17], [23, 17], [15.5, 17], [15.2, 15.9], [17, 15.1], [20.5, 15.25], [22.2, 14.9], [22.9, 13.6], [22.75, 11.2], [22.9, 9], [23, 6.4], [23.2, 4], [22.9, 2]],
    // Hanlu's own coast
    [[13, 15.6], [13, 18.6], [14.5, 19.6], [14.5, 30.3], [22, 30.9], [30.6, 30.4], [31, 24], [31, 16]]],
  // Carillon with the islands around it, the way they are
  moors: [
    [[46.4, .2], [46, 6], [46.6, 11.5], [48.5, 13.9], [52, 14.2], [56, 14.9], [58.4, 15.2], [61, 14.9], [66, 15], [70.7, 14.8], [70.7, -.6], [68, -.9], [64, -.7], [60, -1.1], [56.5, -.7], [52, -.4]]],
  // New Meridian's banks: the east one, the north shore, the west one (part of the continent)
  banks: [
    [[9.9, 15.9], [8.9, 17.4], [8.35, 19.4], [8, 21], [7.96, 23], [8, 25], [8.2, 26.6], [8.9, 27.7], [10, 28.5], [11.4, 28.7], [12.6, 28], [13.2, 26.7], [13.5, 25], [13.4, 23], [13.7, 21], [13.5, 19.4], [14.2, 18.2], [14, 16.2], [12, 16.1]],
    [[4.7, 19.35], [4.3, 18.4], [4.6, 17.2], [5.6, 16.6], [6.9, 16.75], [7.5, 17.6], [7.4, 18.7], [7.2, 19.4]],
    [[46.5, 14], [48.6, 14.9], [50.2, 15.6], [51.1, 16.9], [51.75, 18.6], [51.9, 21], [51.88, 24.2], [51.7, 27], [51.1, 28.6], [49.7, 29.7], [47.8, 30.2], [46.5, 31]]],
  // islands in the southern sea: middle, how wide, how high
  // rivers go on beyond the squares: width at both ends in metres, height of the water at both ends, the way. A lake is a short wide one
  rivers: [
    [70, 330, 60, -1.7, [[30.2, 15.3], [30.9, 16.2], [31.15, 17.4], [30.95, 18.8], [31.2, 20.2], [31, 21.4], [31.4, 22.1], [32, 22.45]]],
    [330, 420, -1.7, -1.7, [[45.29, 30], [45.62, 30.5], [45.7, 31], [46.05, 31.5], [46.1, 32.2]]],
    [46, 46, -81, -81, [[24, 11.43], [23.8, 11.4], [23.6, 11.5]]], [520, 420, -81, -81, [[23.62, 11.5], [23.45, 11.62]]],
    [46, 60, -63.8, -7.5, [[28.26, 14], [28.4, 14.35], [28.9, 14.6], [29.7, 14.75], [30.8, 14.7], [32, 14.85], [33.2, 14.6], [34.6, 14.75], [35.9, 14.4], [36.7, 14.2]]]],
  isles: [[13.9, 30.7, .5, 35], [3.6, 31.1, .55, 50], [19.4, 30.9, .5, 60], [25.6, 30.6, .45, 45]],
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
  return { id, h, w, ways };
}

// ---- the photograph of the country around a land shows it in its own light and season: it is freed from its sun like the land's own (build-land.mjs), and then translated,
// colour by colour, into what the land's picture has at the same place
const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= .04045 ? i / 255 / 12.92 : ((i / 255 + .055) / 1.055) ** 2.4)), enc = v => (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);
function unlit(P, h) {
  const n = WN, F = new Float32Array(n * n * 3), S = [], nrm = k => { const i = k % n, j = k / n | 0, gx = (h[k + (i < n - 1)] - h[k - (i > 0)]) / (2 * R), gz = (h[Math.min(n - 1, j + 1) * n + i] - h[Math.max(0, j - 1) * n + i]) / (2 * R), l = Math.hypot(gx, gz, 1); return [-gx / l, 1 / l, -gz / l]; };
  for (let i = 0; i < F.length; i++) F[i] = lin[P[i]];
  const lum = k => F[k * 3] * .3 + F[k * 3 + 1] * .59 + F[k * 3 + 2] * .11;
  for (let j = 8; j < n; j += 13) for (let i = 8; i < n; i += 13) { const k = j * n + i, v = nrm(k); if (v[1] < .985 && h[k] > 3 && lum(k) > .004) S.push([v, lum(k)]); }
  let best = { r: 0 };
  for (let e = 20; e <= 75; e += 5) for (let a = 0; a < 360; a += 10) {
    const s = [Math.cos(a * .01745) * Math.cos(e * .01745), Math.sin(e * .01745), Math.sin(a * .01745) * Math.cos(e * .01745)]; let sx = 0, sy = 0, xx = 0, yy = 0, xy = 0;
    for (const [v, l] of S) { const x = Math.max(0, v[0] * s[0] + v[1] * s[1] + v[2] * s[2]); sx += x; sy += l; xx += x * x; yy += l * l; xy += x * l; }
    const m = S.length, r = (m * xy - sx * sy) / Math.sqrt((m * xx - sx * sx) * (m * yy - sy * sy)), B = (m * xy - sx * sy) / (m * xx - sx * sx); if (r > best.r) best = { r, s, e, a, B, A: (sy - B * sx) / m };
  }
  console.log('  photograph: sun', best.a, best.e, 'fit', best.r.toFixed(2)); if (best.r < .2) return F;
  const amb = Math.max(.012, best.A), flat = amb + best.B * best.s[1];
  for (let k = 0; k < n * n; k++) { const v = nrm(k), d = Math.max(0, v[0] * best.s[0] + v[1] * best.s[1] + v[2] * best.s[2]), f = clamp(flat / Math.max(amb * .8, amb + best.B * d), .55, 2.6); for (let c = 0; c < 3; c++) F[k * 3 + c] *= f; }
  return F;
}
// learns from the points where both are known (`use`) what every colour of A becomes in B (n values a point), and does it to all of A
function translate(A, B, n, use) {
  const Q = 12, q = Q * Q * Q, T = new Float64Array(q * (n + 1)), c = [0, 0, 0], eight = (k, f) => {
    for (let e = 0; e < 3; e++) c[e] = clamp(enc(clamp(A[k * 3 + e])) * (Q - 1), 0, Q - 1.001);
    const [x, y, z] = c, i = x | 0, j = y | 0, l = z | 0; for (let a = 0; a < 8; a++) f(((i + (a & 1)) * Q + j + (a >> 1 & 1)) * Q + l + (a >> 2), (a & 1 ? x - i : 1 - x + i) * (a & 2 ? y - j : 1 - y + j) * (a & 4 ? z - l : 1 - z + l));
  };
  for (let k = 0; k < use.length; k++) if (use[k]) eight(k, (t, w) => { t *= n + 1; for (let e = 0; e < n; e++) T[t + e] += B[k * n + e] * w; T[t + n] += w; });
  // colours never met there become what their neighbours become
  for (let r = 0; r < Q * 2; r++) { const o = T.slice(); for (let t = 0; t < q; t++) if (o[t * (n + 1) + n] < 4) for (const d of [1, -1, Q, -Q, Q * Q, -Q * Q]) { const u = t + d; if (u < 0 || u >= q || Math.abs(u % Q - t % Q) > 1 || Math.abs((u / Q | 0) % Q - (t / Q | 0) % Q) > 1) continue; const w = .02 * Math.min(1, o[u * (n + 1) + n]) / (o[u * (n + 1) + n] || 1) * 4; for (let e = 0; e <= n; e++) T[t * (n + 1) + e] += o[u * (n + 1) + e] * w; } }
  const O = new Float32Array(use.length * n);
  for (let k = 0; k < use.length; k++) eight(k, (t, w) => { t *= n + 1; const m = T[t + n]; if (m > 0) for (let e = 0; e < n; e++) O[k * n + e] += T[t + e] / m * w; });
  return O;
}

const inside = (P, x, z) => { let o = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) o = !o; } return o; };
// a land with the country around it, WN x WN points of R metres, the square in the middle: h ground or bed, w level of the water or -1e4, c colour and the shares of woods and rock
async function around(L) {
  const n = WN, o = WIDE / R, m = SIDE / R, G = GEO[L.id], { from } = PLACE[L.id], h = new Float32Array(n * n), w = new Float32Array(n * n).fill(-1e4), at = (i, j) => (j + o) * n + i + o, cell = SIDE / NH, dir = `${RAW}/land/${L.id}_wide/`;
  const bi = (S, N, u, v) => { u = clamp(u, 0, N - 1.001); v = clamp(v, 0, N - 1.001); const i = u | 0, j = v | 0, k = j * N + i; return lerp(lerp(S[k], S[k + 1], u - i), lerp(S[k + N], S[k + N + 1], u - i), v - j); };
  const f = fs.readFileSync(dir + 'h.f32'), D = new Float32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)), P = await sharp(dir + 'c.png').removeAlpha().raw().toBuffer(), q = WH / WN;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = bi(D, WH, (i + .5) * q - .5, (j + .5) * q - .5) - G.base;
  const F = unlit(P, h), B = new Float32Array(n * n * 5), use = new Uint8Array(n * n), C = await sharp(`assets/land_${L.id}_c.webp`).resize(m, m).removeAlpha().raw().toBuffer(), K = await sharp(`assets/land_${L.id}_m.webp`).resize(m, m).removeAlpha().raw().toBuffer();
  // water outside: the sea by height and colour, lakes where the survey is perfectly level
  let wet = new Uint8Array(n * n); const lev = new Float32Array(n * n).fill(SEA);
  for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
    const k = j * n + i, y = h[k] + G.base, r = P[k * 3], g = P[k * 3 + 1], b = P[k * 3 + 2];
    if (G.sea) wet[k] = y < .45 || y < 2.6 && b > r * 1.1 || y < 40 && (b > r * 1.35 && b > g * 1.12 || r + g + b < 6) ? 1 : 0; // the survey has ground in places where the camera saw the sea
    else if (L.id === 'valdorne' && Math.abs(h[k + 2] - h[k]) + Math.abs(h[k - 2] - h[k]) + Math.abs(h[k + 2 * n] - h[k]) + Math.abs(h[k - 2 * n] - h[k]) < .05 && P[k * 3] + P[k * 3 + 1] + b < 190) { wet[k] = 1; lev[k] = h[k]; }
  }
  for (let r = 0; r < 4; r++) { const a = wet.slice(); for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) { const k = j * n + i; let s = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) s += a[k + y * n + x]; wet[k] = s > 4 ? 1 : 0; if (wet[k] && !a[k] && !G.sea) lev[k] = Math.max(...[-1, 1, -n, n].map(e => a[k + e] ? lev[k + e] : -1e4)); } }
  const inner = new Float32Array(m * m), town = new Uint8Array(m * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const u = (i + .5) * R, v = (j + .5) * R, k = at(i, j), y = bi(L.h, NH, u / cell - .5, v / cell - .5), l = L.w[Math.min(NW - 1, v * NW / SIDE | 0) * NW + Math.min(NW - 1, u * NW / SIDE | 0)], e = j * m + i, x = u + from[0], z = v + from[1];
    inner[e] = y; if (l > y) w[k] = l; town[e] = G.site.some(p => inside(p, x, z)) ? 1 : 0; use[k] = l > y || town[e] || (i & 1) ? 0 : 1;
    for (let c = 0; c < 3; c++) B[k * 5 + c] = lin[C[e * 3 + c]]; B[k * 5 + 3] = K[e * 3] / 255; B[k * 5 + 4] = K[e * 3 + 1] / 255;
  }
  const c = translate(F, B, 5, use);
  // how the translated picture differs from the land's own near the border, softly
  const s = 16, g = m / s, soft = new Float32Array(g * g * 6);
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const k = at(i, j), t = ((j / s | 0) * g + (i / s | 0)) * 6; if (w[k] < -9e3 && !town[j * m + i]) { for (let e = 0; e < 5; e++) soft[t + e] += B[k * 5 + e] - c[k * 5 + e]; soft[t + 5]++; } }
  const off = (u, v, e) => { let a = 0, b = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const t = (clamp((v / s | 0) + y, 0, g - 1) * g + clamp((u / s | 0) + x, 0, g - 1)) * 6; a += soft[t + e]; b += soft[t + 5]; } return b > 20 ? a / b : 0; };
  const deep = edt(wet.map(v => v ^ 1), n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, a = i - o, b = j - o, u = clamp(a, 0, m - 1), v = clamp(b, 0, m - 1), d = Math.hypot(a - u, b - v) * R, e = v * m + u;
    if (!d) { h[k] = inner[e]; for (let t = 0; t < 5; t++) c[k * 5 + t] = B[k * 5 + t]; continue; }
    const z = at(u, v), t = 1 - smooth(0, 700, d), y = 1 - smooth(0, 1800, d), keep = 120 + 1500 * clamp(fbm((i + u) * .0156, (j + v) * .0156, 1, 61) + .25);
    if (wet[k] && w[z] < -9e3 && d < keep) { h[k] = Math.max(.4, inner[e] * (1 - d / keep)); c.fill(0, k * 5 + 3, k * 5 + 5); for (let q = 0; q < 3; q++) c[k * 5 + q] = B[z * 5 + q]; continue; } // no coast runs along the edge of a square
    if (wet[k]) { w[k] = lev[k]; h[k] = lev[k] - 1.2 - Math.min(25, deep[k] * R * .06); }
    if ((w[z] > -9e3) === (w[k] > -9e3)) h[k] += (inner[e] - (w[z] > -9e3 ? w[z] - 1.2 - Math.min(25, deep[z] * R * .06) : bi(D, WH, (u + o + .5) * q - .5, (v + o + .5) * q - .5) - G.base)) * t;
    if (y > 0) for (let q = 0; q < 5; q++) c[k * 5 + q] = clamp(c[k * 5 + q] + off(u, v, q) * y, q < 3 ? .004 : 0, 1);
  }
  console.log(' ', L.id, 'with the country around it');
  return Object.assign(L, { H: h, V: w, C: c });
}

// a picture of polygons as numbers 0..1, drawn round the edges of the world too; pad: points added on every side
async function raster(polys, pad = 0) {
  const w = NX + pad * 2, h = NZ + pad * 2, s = 1000 / R, d = [];
  for (const p of polys) for (const a of [-48, 0, 48]) for (const b of [-32, 0, 32]) d.push('M' + p.map(([x, z]) => `${((x + a) * s + pad).toFixed(1)} ${((z + b) * s + pad).toFixed(1)}`).join('L') + 'Z');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/><g fill="#fff">${d.map(q => `<path d="${q}"/>`).join('')}</g></svg>`; // each on its own: two that run opposite ways would cut holes into one another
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

// how far inside these outlines every point is, in metres; below zero: how far out at sea
async function shore(polys, isles = []) {
  const pad = 192, w = NX + pad * 2, h = NZ + pad * 2, m = await raster(polys, pad), a = edt(m.map(v => v > 127 ? 0 : 1), w, h), b = edt(m.map(v => v > 127 ? 1 : 0), w, h), o = new Float32Array(N);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = (i + .5) * R / 1000, z = (j + .5) * R / 1000, dx = fbm(x, z, 1, 1) * 900 + fbm(x, z, 4, 11, 3) * 260, dz = fbm(x, z, 1, 5) * 900 + fbm(x, z, 4, 15, 3) * 260;
    const p = Math.round(clamp(i + pad + dx / R, 0, w - 1)), q = Math.round(clamp(j + pad + dz / R, 0, h - 1)), k = q * w + p;
    let s = (a[k] - b[k]) * R;
    for (const [cx, cz, r] of isles) { const ex = Math.abs(mod(x - cx + 24, 48) - 24) * 1000, ez = Math.abs(mod(z - cz + 16, 32) - 16) * 1000; s = Math.max(s, r * 500 * (1 + fbm(x, z, 1, 21) * 1.6 + fbm(x, z, 4, 25) * .8) - Math.hypot(ex, ez)); }
    o[j * NX + i] = s;
  }
  return o;
}

// for every point near a river of COAST: how far from its middle, half its width there, and how high the water is
function streams() {
  const o = new Float32Array(N * 3).fill(1e9), reach = 90;
  for (const [w0, w1, y0, y1, p] of COAST.rivers) {
    const at = [], S = 1000 / R; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = Math.ceil(Math.hypot(c - a, d - b) * S / 2); for (let t = 0; t < n; t++) at.push([lerp(a, c, t / n) * S, lerp(b, d, t / n) * S]); }
    for (let r = 0; r < 60; r++) for (let i = 1; i < at.length - 1; i++) for (const e of [0, 1]) at[i][e] = at[i][e] * .5 + (at[i - 1][e] + at[i + 1][e]) * .25; // rounder bends
    at.forEach(([x, z], i) => {
      const t = i / at.length, hw = lerp(w0, w1, t) / 2 * (1 + .5 * fbm(x / S, z / S, 4, 95)), y = lerp(y0, y1, t);
      for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) { const q = Math.floor(x) + a, r = Math.floor(z) + b, k = (mod(r, NZ) * NX + mod(q, NX)) * 3, d = Math.hypot(q + .5 - x, r + .5 - z) * R; if (d - hw < o[k] - o[k + 1]) { o[k] = d; o[k + 1] = hw; o[k + 2] = y; } }
    });
  }
  return o;
}

// New Meridian's own ground, x, z in its own measure: the island and the bank across the river as the game plans them. null: open country or water
function meridian(x, z) {
  if (!(Math.abs(x) < 1300 && Math.abs(z) < 3000) && !(Math.abs(z) < 3200 && x >= 1300 && x < 2560)) return null;
  return onLand(x, z) ? terrain(x, z) : -12;
}
// how much of a town there is on its banks: thick along the rivers, thin further out
const suburb = (x, z) => { // kilometres, own measure
  const n = fbm(x, z, 2, 71) * .9 + fbm(x, z, 1, 75) * .5, west = x < -2 ? 1 - smooth(-3.1, -5.6, x) : 0, east = x > 1.3 ? 1 - smooth(3, 5.6, x) : 0, north = x > -2.4 && x < 1.3 && z < -3 ? 1 - smooth(-4.2, -5.8, z) : 0;
  return smooth(.38, .95, Math.max(west * (1 - smooth(3.4, 6, Math.abs(z + .3))), east * (1 - smooth(3.4, 5.6, Math.abs(z))), north * .9) + n * 1.5);
};

// ---- the whole world on one grid: h ground or bed, w level of the water or -1e4, c colour, woods, rock, town: how much of a town there is
async function build() {
  const land = []; for (const id of LANDS) land.push(await around(await readLand(id))); // one after the other: each needs a lot of memory
  const e1 = await shore(COAST.main), e2 = await shore([...COAST.moors, ...COAST.banks], COAST.isles), eb = await shore(COAST.banks), rv = streams(), h = new Float32Array(N), w = new Float32Array(N).fill(-1e4), c = new Float32Array(N * 5), town = new Float32Array(N), who = new Uint8Array(N);
  const half = SIDE / R / 2, mid = LANDS.map(id => PLACE[id].at.map(v => v / R + half)), near = (v, m) => mod(v + m / 2, m) - m / 2, car = land[0], M5 = PLACE.meridian, o5 = WIDE / R;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, X = (i + .5) * R / 1000, Z = (j + .5) * R / 1000, e = Math.max(e1[k], e2[k]), cont = smooth(-300, 500, e1[k]); let sw = 0, bh = 0, dm = 1e9, top = 0, tw = -1e4, sc = 0, ss = 0; const bc = [0, 0, 0, 0, 0];
    for (let n = 0; n < 4; n++) {
      let a = near(i - mid[n][0], NX), b = near(j - mid[n][1], NZ); const d = Math.hypot(Math.max(0, Math.abs(a + .5) - half), Math.max(0, Math.abs(b + .5) - half)) * R; // from the square
      if (!n && a < -WN / 2) a = Math.max(3 - WN / 2, -WN - 1 - a); // Carillon's islands go on mirrored, far out in the ocean
      if (Math.abs(a + .5) > WN / 2 - 1 || Math.abs(b + .5) > WN / 2 - 1) continue;
      const q = (b + WN / 2) * WN + a + WN / 2, L = land[n], g = d ? 1 / (d + 30) ** 2.5 * (n ? cont * (1 - smooth(7000, 8900, d)) : 1) + 1e-14 : 1e9, g3 = g * g;
      sw += g; bh += L.H[q] * g; sc += g3; if (Math.abs(L.V[q] - SEA) < .5) ss += g; for (let t = 0; t < 5; t++) bc[t] += L.C[q * 5 + t] * g3; if (d < dm) dm = d; if (g > top) { top = g; tw = L.V[q]; }
    }
    if (dm === 0) who[k] = 1; if (sw) { bh /= sw; for (let t = 0; t < 5; t++) bc[t] /= sc; }
    const free = smooth(60, 1300, dm), lx = X * 1000 - M5.at[0] + M5.from[0], lz = Z * 1000 - M5.at[1] + M5.from[1], own = X < 14 && Z > 16 && Z < 30, y5 = own ? meridian(lx, lz) : null;
    let y = bh, lv = tw > -9e3 && (Math.abs(tw - SEA) > .5 || bh < SEA) ? tw : -1e4;
    if (dm > 0) {
      if (lv < -9e3 && bh < SEA && ss > sw * .5) lv = SEA; // where one sea fades into another
      if (y > 5) y = lerp(y, 5 + (y - 5) * smooth(-60, 2600, e), free); // mountains come down to the coast
      if (lv < -9e3 && e > 0) y = lerp(y, Math.max(y, .4 + 2.4 * smooth(0, 300, e)), (1 - smooth(900, 1800, e)) * smooth(0, 900, dm));
      const x5 = near(X - 7, 48), z5 = near(Z - 23, 32), g = smooth(0, 160, eb[k]) * (1 - smooth(0, 2, Math.hypot(Math.max(0, Math.abs(x5) - 7), Math.max(0, Math.abs(z5) - 7))));
      if (g > 0) { // New Meridian's banks: Carillon's hills, turned round and not as high
        const li = Math.round((x5 + 7) * 1000 / R), lj = Math.round((z5 + 7) * 1000 / R), [u, v, up] = x5 > .8 ? [150 + lj * .62, 40 + (li - 512) * .95, .5] : z5 < -3 && x5 > -3.1 ? [li + 140, lj + 220, .4] : [140 + lj * .66, 40 + (250 - li) * .95, .6], q = (clamp(v | 0, 0, 895) + o5) * WN + clamp(u | 0, 0, 895) + o5, f = car.C[q * 5 + 3], s = suburb(lx > 7500 + 24e3 ? lx / 1000 - 48 : lx / 1000, lz / 1000);
        const hill = Math.max(0, Math.max(car.H[q], car.V[q])) * up * smooth(150, 2300, eb[k]) * (1 - .8 * s), n = .72 + 1.1 * (fbm(X, Z, 8, 81, 3) + .25), wood = clamp(f * .8 + fbm(X, Z, 2, 85) * 1.3 - .1 - s) , G = [lerp(.092, .034, wood) * n, lerp(.116, .052, wood) * n, lerp(.044, .018, wood) * n];
        for (let t = 0; t < 3; t++) bc[t] = lerp(bc[t], lerp(G[t], [.128, .126, .118][t] * (.75 + .5 * hash(i, j, 9)), s * .8), g);
        bc[3] = lerp(bc[3], wood, g); bc[4] *= 1 - g; y = lerp(y, 1 + 2.5 * smooth(0, 120, eb[k]) + hill + 6 * smooth(200, 900, eb[k]) * (.5 + fbm(X, Z, 1, 91)), g); lv = -1e4; town[k] = s * g;
      }
      for (const [cx, cz, r, up] of COAST.isles) { const l = Math.hypot(near(X - cx, 48), near(Z - cz, 32)) / r * 2; if (l < 1.3 && e > 0) { y = Math.max(y, 1 + up * (1 - smooth(0, 1.1, l)) * (.8 + fbm(X, Z, 4, 51) * 2)); lv = -1e4; [.05, .062, .024, .5, .1].forEach((v, t) => { bc[t] = v; }); } }
      if (e < 0) { y = lerp(bh, Math.min(bh, -3 - smooth(0, 900, -e) * 26), smooth(0, 60, dm)); lv = SEA; }
      const d = rv[k * 3], hw = rv[k * 3 + 1], b = rv[k * 3 + 2];
      if (d < 1400 && (lv < -9e3 || lv > b + 1)) { // a valley as deep as the river needs it, and its banks
        y = Math.min(y, b + .8 + Math.max(0, d - hw) * lerp(.12, .42, smooth(0, 500, d - hw))); if (d > hw) y = lerp(Math.max(y, b + .8), y, smooth(hw + 60, hw + 400, d)); else { lv = b; y = b - .5 - 5 * (1 - (d / hw) ** 2); }
      }
      if (y5 !== null) { y = y5; lv = y < SEA ? SEA : -1e4; town[k] = y5 > 0 ? 1 : 0; who[k] = 5; const p = lx > PARK.x0 && lx < PARK.x1 && lz > PARK.z0 && lz < PARK.z1; (p ? [.05, .075, .026, .6, 0] : [.13, .125, .115, 0, 0]).forEach((v, t) => { bc[t] = v; }); if (p) town[k] = 0; }
    }
    h[k] = y; w[k] = lv > y ? lv : -1e4; for (let t = 0; t < 5; t++) c[k * 5 + t] = bc[t];
    if (w[k] > -9e3 && dm > 0) { const d = clamp((lv - y) / 6); [[.16, .02], [.15, .05], [.11, .06], [0, 0], [0, 0]].forEach(([a, b], t) => { c[k * 5 + t] = lerp(a, b, d); }); }
  }
  return { land, h, w, c, town, who };
}

// ---- the chart, in the colours of the lands' charts: hills lit from the north-west, darker under trees, grey where it is bare, quiet water
async function chart(M) {
  const D = Buffer.alloc(N * 3), K = (i, j) => mod(j, NZ) * NX + mod(i, NX);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, o = k * 3;
    if (M.w[k] > -9e3) { D[o] = 14; D[o + 1] = 25; D[o + 2] = 33; continue; }
    const s = clamp(.92 + (M.h[K(i - 1, j - 1)] - M.h[K(i + 1, j + 1)]) / R * -.34, .38, 1.75), t = M.c[k * 5 + 3], r = M.c[k * 5 + 4], up = clamp(M.h[k] / 1400) * 26, b = M.who[k] === 5 ? 0 : M.town[k] * (.35 + .5 * hash(i, j, 3));
    D[o] = (35 + r * 26 - t * 9 + up) * s; D[o + 1] = (44 + r * 20 + t * 5 + up) * s; D[o + 2] = (45 + r * 27 - t * 9 + up * 1.15) * s;
    if (b) [40, 51, 60].forEach((v, e) => { D[o + e] = lerp(D[o + e], v, b); });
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
