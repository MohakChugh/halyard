// One model of the whole world, 48 x 32 km, laid out like src/world/atlas.js:   node tools/build-world.mjs     (about five minutes and 6 GB of memory; STEP=31.25 for a quick look)
// The five squares come from the lands' own files. What lies between and around them is the real country around the measured places, faded into one another, with a coast
// where COAST wants one. That country is fetched once, with the numbers of raw/land/<id>/from.json (RAW=<folder>: where the raw material is, if not in raw/):
//   node tools/fetch-land.mjs <id>_wide <lat> <lon> 32 <turn> 14 14 3072 4096
// -> assets/world.webp                  the chart for the giant map, in the colours of the lands' charts (LandMap)
//    assets/world_c.webp, world_cs.webp what the ground looks like from far away, squeezed into a square; the small one is for phones
//    assets/world_m.webp                woods (red) and bare rock (green)
//    assets/world.bin, world_s.bin      heights, what is water, the houses of the five cities as boxes, their lamps: read by src/world/horizon.js. The small one is for phones
import fs from 'node:fs';
import zlib from 'node:zlib';
import sharp from 'sharp';
import { PLACE, SIDE, W, H } from '../src/world/atlas.js';
import { GEO, NH, NW, SEA } from '../src/world/lands/geo.js';
import { makePlan, onLand, terrain, PARK, LAKE } from '../src/world/plan.js';
import { ISLES, isleAt } from '../src/world/isles.js';

const { min, max, abs, floor, ceil, round, hypot, cos, sin, sqrt, exp } = Math;
const R = +(process.env.STEP ?? 7.8125), NX = W / R, NZ = H / R, N = NX * NZ, KM = R / 1000; // metres per point, and how many points
const SQ = SIDE / R, OUT = 9000 / R, WN = SQ + 2 * OUT, RAW = process.env.RAW ?? 'raw', DIR = process.env.OUT ?? 'assets'; // a land's square; how far the country around it reaches on every side; both together
const LANDS = ['carillon', 'valdorne', 'hanlu', 'ravipura'], DRY = -1e4;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t, mod = (v, m) => ((v % m) + m) % m;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- where there may be land. Kilometres in the world; a polygon may hang over the edge, the world is round
const COAST = {
  main: [
    // Valdorne, the ground between it, Hanlu and Ravipura, and Ravipura's own coast towards New Meridian
    [[23.2, -1.2], [24.6, -1.5], [27, -1.3], [30, -1.6], [31.3, -2.6], [31, -4], [36, -4], [46, -2.6], [47.2, -3.2], [47.1, -1.9], [45.7, -1.1], [44.2, -.7], [42.9, .2], [42.3, 1.6], [42.2, 3.4],
      [41.6, 5], [42.1, 6.6], [43, 7.8], [42.8, 9.4], [42.4, 10.6], [43, 12], [43.6, 13.2], [44.6, 13.9], [45.9, 14.1], [47.1, 14.7], [47.6, 15.9], [47, 16.9], [46.75, 17.7], [47.5, 18.6], [47.55, 19.6],
      [46.85, 20.5], [47.3, 21.4], [47.6, 22.6], [46.8, 23.6], [46.7, 24.5], [47.5, 25.4], [47.3, 26.5], [46.75, 27.4], [47.55, 28.5], [47.2, 29.6], [47.7, 30.6], [46.8, 31.4], [40, 31], [30, 28], [29.3, 22], [29.6, 17], [23, 17], [15.5, 17], [15.2, 15.9],
      [17, 15.1], [20.5, 15.25], [22.2, 14.9], [22.9, 13.6], [22.75, 11.2], [22.9, 9], [23, 6.4], [23.2, 4], [22.9, 2]],
    // Hanlu's own coast
    [[15.3, 15.5], [14.4, 16.3], [14.7, 17.1], [15.6, 17.7], [15.1, 18.5], [14.35, 19.1], [14.5, 20], [15.4, 20.7], [15.5, 21.3], [14.7, 22], [14.5, 30.3], [22, 30.9], [30.6, 30.4], [31, 24], [31, 16]]],
  // Carillon with the islands around it, the way they are
  moors: [
    [[46.4, .2], [46, 6], [46.6, 11.5], [48.5, 13.9], [52, 14.2], [56, 14.9], [58.4, 15.2], [61, 14.9], [66, 15], [70.7, 14.8], [70.7, -.6], [68, -.9], [64, -.7], [60, -1.1], [56.5, -.7], [52, -.4]]],
  // rivers go on beyond the squares: width at both ends in metres, height of the water at both ends, the way. A lake is a short wide one
  rivers: [
    [3, 330, SEA, SEA, [[31.6, 16.2], [31.45, 16.9], [31.1, 17.7], [30.95, 18.8], [31.2, 20.2], [31, 21.4], [31.4, 22.1], [32, 22.45]]],
    [330, 420, SEA, SEA, [[45.29, 30], [45.62, 30.5], [45.7, 31], [46.05, 31.5], [46.1, 32.2]]],
    [46, 46, -81, -81, [[24, 11.43], [23.85, 11.4], [23.7, 11.5]]], [70, 330, -81, -81, [[23.78, 10.3], [23.66, 10.7], [23.7, 11.2], [23.64, 11.6]]], [330, 60, -81, -81, [[23.64, 11.6], [23.72, 11.9], [23.68, 12.3], [23.8, 12.7]]],
    [46, 60, -63.8, -7.5, [[28.26, 14], [28.4, 14.35], [28.9, 14.6], [29.7, 14.75], [30.8, 14.7], [32, 14.85], [33.2, 14.6], [34.6, 14.75], [35.9, 14.4], [36.7, 14.2]]]],
};
// what the game does to the colours of the ground when it is far away (land.js), so that a land looks the same from outside: trees in the two colours of its woods, turf put right, snow above
// a height, water with the light it throws back and the light it swallows per metre
const FAR = {
  hanlu: { wood: [[.0659, .0978, .0245], [.0741, .1064, .0296]], turf: [.88, 1.11, .42, .65], back: [.011, .034, .035], eat: [.85, .46, .50] },
  carillon: { wood: [[.0342, .0518, .0224], [.1100, .0739, .0185]], back: [.016, .022, .018], eat: [.50, .40, .60] },
  valdorne: { wood: [[.0339, .0512, .0222], [.0726, .0758, .0208]], snow: [1080, 380], back: [.013, .046, .050], eat: [.45, .14, .13] },
  ravipura: { wood: [[.0645, .0765, .0203], [.0680, .0846, .0223]], back: [.046, .050, .026], eat: [.60, .46, .70] },
};

// noise that closes at the edges of the world; f: how many waves per kilometre (a whole number)
const hash = (i, j, s) => {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(s, 1440662683) | 0;
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
};
const noise1 = (x, z, f, s) => {
  const X = x * f, Z = z * f, i = floor(X), j = floor(Z), u = X - i, v = Z - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v), I = 48 * f, J = 32 * f;
  const a = mod(i, I), b = mod(i + 1, I), c = mod(j, J), d = mod(j + 1, J);
  return lerp(lerp(hash(a, c, s), hash(b, c, s), p), lerp(hash(a, d, s), hash(b, d, s), p), q);
};
// the noise land.js mixes the two colours of its woods with: in groves of about 200 m. x, z: the land's own metres
const grove = (x, z) => {
  x = (x + 900) / 210; z = (z - 400) / 210; const i = floor(x), j = floor(z), u = x - i, v = z - j, p = u * u * (3 - 2 * u), q = v * v * (3 - 2 * v);
  return smooth(.35, .7, lerp(lerp(hash(i, j, 0), hash(i + 1, j, 0), p), lerp(hash(i, j + 1, 0), hash(i + 1, j + 1, 0), p), q) * .6 + .2);
};
const fbm = (x, z, f, s, n = 4) => { let o = 0, a = .5; for (let k = 0; k < n; k++, f *= 2, a /= 2) o += (noise1(x, z, f, s + k) - .5) * a; return o; };
// colours: sRGB bytes to light and back
const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= .04045 ? i / 255 / 12.92 : ((i / 255 + .055) / 1.055) ** 2.4)), enc = v => (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);
const byte = v => round(255 * enc(clamp(v))), luma = (r, g, b) => r * .2126 + g * .7152 + b * .0722;
// a number between the points of a square sheet
const bi = (S, n, u, v) => {
  u = clamp(u, 0, n - 1.001); v = clamp(v, 0, n - 1.001);
  const i = u | 0, j = v | 0, k = j * n + i, f = u - i;
  return lerp(lerp(S[k], S[k + 1], f), lerp(S[k + n], S[k + n + 1], f), v - j);
};
const inside = (P, x, z) => {
  let o = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, az] = P[i], [bx, bz] = P[j]; if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) o = !o; }
  return o;
};
const log = (...a) => console.log(`${(performance.now() / 1000).toFixed(0).padStart(4)} s `, ...a);

// one land out of its files: heights, level of the water, roads and rails, single houses
async function readLand(id) {
  const b = zlib.inflateSync(fs.readFileSync(`assets/land_${id}.bin`)), n = b.readUInt32LE(0), head = JSON.parse(b.subarray(4, 4 + n).toString());
  const hi = 4 + n, lo = hi + NH * NH, Q = new Int32Array(NH * NH), h = new Float32Array(NH * NH);
  for (let j = 0; j < NH; j++) for (let i = 0; i < NH; i++) {
    const k = j * NH + i, z = b[hi + k] << 8 | b[lo + k];
    Q[k] = (z >> 1 ^ -(z & 1)) + (i ? Q[k - 1] : 0) + (j ? Q[k - NH] : 0) - (i && j ? Q[k - NH - 1] : 0);
    h[k] = head.lo + Q[k] * head.step;
  }
  let o = lo + NH * NH; const w = new Float32Array(NW * NW);
  for (let k = 0; k < NW * NW; k++, o += 2) { const v = b.readInt16LE(o); w[k] = v === -32768 ? DRY : v / 10; }
  const ways = head.ways.map(q => {
    const p = [];
    for (let i = 0; i < q.n; i++, o += 16) p.push([b.readFloatLE(o), b.readFloatLE(o + 8), b.readFloatLE(o + 12)]);
    return { ...q, p };
  });
  const homes = []; for (let i = 0; i < head.homes; i++, o += 4) homes.push([b.readInt16LE(o) / 4, b.readInt16LE(o + 2) * 1.25 / 4]);
  return { id, h, w, ways, homes };
}

// ---- the photograph of the country around a land shows it in its own light and season: it is freed from its sun like the land's own (build-land.mjs), and then translated,
// colour by colour, into what the land's picture has at the same place
function unlit(P, h) {
  const n = WN, F = new Float32Array(n * n * 3), S = [], v = [0, 0, 0];
  const face = k => {
    const i = k % n, j = k / n | 0, x = (h[k + (i < n - 1)] - h[k - (i > 0)]) / (2 * R), z = (h[min(n - 1, j + 1) * n + i] - h[max(0, j - 1) * n + i]) / (2 * R), l = hypot(x, z, 1);
    v[0] = -x / l; v[1] = 1 / l; v[2] = -z / l;
  };
  for (let i = 0; i < F.length; i++) F[i] = lin[P[i]];
  const lum = k => F[k * 3] * .3 + F[k * 3 + 1] * .59 + F[k * 3 + 2] * .11, step = 200 / R | 0;
  for (let j = 8; j < n; j += step) for (let i = 8; i < n; i += step) { const k = j * n + i; face(k); if (v[1] < .985 && h[k] > 3 && lum(k) > .004) S.push([...v, lum(k)]); }
  let best = { r: 0 };
  for (let e = 20; e <= 75; e += 5) for (let a = 0; a < 360; a += 10) {
    const s = [cos(a * .01745) * cos(e * .01745), sin(e * .01745), sin(a * .01745) * cos(e * .01745)]; let sx = 0, sy = 0, xx = 0, yy = 0, xy = 0;
    for (const [p, q, r, l] of S) { const x = max(0, p * s[0] + q * s[1] + r * s[2]); sx += x; sy += l; xx += x * x; yy += l * l; xy += x * l; }
    const m = S.length, r = (m * xy - sx * sy) / sqrt((m * xx - sx * sx) * (m * yy - sy * sy)), B = (m * xy - sx * sy) / (m * xx - sx * sx);
    if (r > best.r) best = { r, s, e, a, B, A: (sy - B * sx) / m };
  }
  log('  sun in the photograph', best.a, best.e, 'fit', best.r.toFixed(2));
  if (best.r < .2) return F;
  const { s, A, B } = best, amb = max(.012, A), flat = amb + B * s[1];
  for (let k = 0; k < n * n; k++) {
    face(k); const d = max(0, v[0] * s[0] + v[1] * s[1] + v[2] * s[2]), f = clamp(flat / max(amb * .8, amb + B * d), .55, 2.6);
    for (let c = 0; c < 3; c++) F[k * 3 + c] *= f;
  }
  return F;
}
// learns from pairs what every colour of A becomes in B (five values a point), and gives that for any colour. from: [index in A, index in B, ...]
function translator(A, B, from) {
  const Q = 12, q = Q * Q * Q, T = new Float64Array(q * 6), t = new Int32Array(8), w = new Float64Array(8);
  const eight = k => {
    const x = clamp(enc(clamp(A[k * 3])) * (Q - 1), 0, Q - 1.001), y = clamp(enc(clamp(A[k * 3 + 1])) * (Q - 1), 0, Q - 1.001), z = clamp(enc(clamp(A[k * 3 + 2])) * (Q - 1), 0, Q - 1.001);
    const i = x | 0, j = y | 0, l = z | 0, u = x - i, v = y - j, s = z - l;
    for (let a = 0; a < 8; a++) { t[a] = (((i + (a & 1)) * Q + j + (a >> 1 & 1)) * Q + l + (a >> 2)) * 6; w[a] = (a & 1 ? u : 1 - u) * (a & 2 ? v : 1 - v) * (a & 4 ? s : 1 - s); }
  };
  for (let p = 0; p < from.length; p += 2) { eight(from[p]); const b = from[p + 1] * 5; for (let a = 0; a < 8; a++) { const c = t[a], f = w[a]; for (let e = 0; e < 5; e++) T[c + e] += B[b + e] * f; T[c + 5] += f; } }
  // colours never met there become what their neighbours become
  for (let r = 0; r < Q * 2; r++) {
    const o = T.slice();
    for (let c = 0; c < q; c++) if (o[c * 6 + 5] < 4) for (const d of [1, -1, Q, -Q, Q * Q, -Q * Q]) {
      const u = c + d; if (u < 0 || u >= q || abs(u % Q - c % Q) > 1 || abs((u / Q | 0) % Q - (c / Q | 0) % Q) > 1) continue;
      const m = o[u * 6 + 5], f = .08 * min(1, m) / (m || 1); for (let e = 0; e <= 5; e++) T[c * 6 + e] += o[u * 6 + e] * f;
    }
  }
  return (k, O) => { O.fill(0); eight(k); for (let a = 0; a < 8; a++) { const c = t[a], m = T[c + 5]; if (m > 0) for (let e = 0; e < 5; e++) O[e] += T[c + e] / m * w[a]; } };
}

// distance in points to the nearest marked point (exact, one pass each way)
function edt(mark, w, h) {
  const I = 1e12, g = new Float32Array(w * h), n = max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let i = 0; i < g.length; i++) g[i] = mark(i) ? 0 : I;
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
  for (let i = 0; i < g.length; i++) g[i] = sqrt(g[i]);
  return g;
}

// ---- a land with the country around it, WN x WN points, the square in the middle: H ground or bed, V level of the water or DRY, C colour (sRGB bytes) and the shares of woods and rock
async function around(L) {
  const n = WN, m = SQ, o = OUT, G = GEO[L.id], { from } = PLACE[L.id], dir = `${RAW}/land/${L.id}_wide/`, at = (i, j) => (j + o) * n + i + o, cell = SIDE / NH, all = n * n;
  const f = fs.readFileSync(dir + 'h.f32'), D = new Float32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)), dn = sqrt(D.length), q = dn / n;
  const survey = (i, j) => bi(D, dn, (i + .5) * q - .5, (j + .5) * q - .5) - G.base, h = new Float32Array(all), w = new Float32Array(all).fill(DRY), C = new Uint8Array(all * 5);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = survey(i, j);
  const P = await sharp(dir + 'c.png').resize(n, n).removeAlpha().raw().toBuffer(), F = unlit(P, h);
  // water outside: the sea by height and colour, lakes where the survey is perfectly level. blank: no photograph there
  let wet = new Uint8Array(all); const lev = new Float32Array(all).fill(SEA), blank = new Uint8Array(all), lake = L.id === 'valdorne', sum = k => P[k * 3] + P[k * 3 + 1] + P[k * 3 + 2], e = round(48 / R);
  for (let k = 0; k < all; k++) if (sum(k) < 6) for (let b = -e; b <= e; b += e) for (let a = -e; a <= e; a += e) { const i = k + b * n + a; if (i >= 0 && i < all) blank[i] = 1; }
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const k = j * n + i, y = h[k] + G.base, r = P[k * 3], g = P[k * 3 + 1], b = P[k * 3 + 2];
    if (G.sea) wet[k] = y < .45 || y < 2.6 && b > r * 1.1 || y < 40 && (b > r * 1.35 && b > g * 1.12 || blank[k]) ? 1 : 0; // the survey has ground in places where the camera saw the sea
    else if (lake && sum(k) < 190 && abs(h[k + 2] - h[k]) + abs(h[k - 2] - h[k]) + abs(h[k + 2 * n] - h[k]) + abs(h[k - 2 * n] - h[k]) < .05) { wet[k] = 1; lev[k] = h[k]; }
  }
  for (let r = 0; r < 4; r++) { // single points go, small gaps close
    const a = wet.slice();
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const k = j * n + i, s = a[k - n - 1] + a[k - n] + a[k - n + 1] + a[k - 1] + a[k] + a[k + 1] + a[k + n - 1] + a[k + n] + a[k + n + 1]; wet[k] = s > 4 ? 1 : 0;
      if (lake && wet[k] && !a[k]) lev[k] = max(...[-1, 1, -n, n].map(e => a[k + e] ? lev[k + e] : DRY));
    }
  }
  for (let i = 0; i < n; i++) for (const r of [1, 0]) { wet[r * n + i] = wet[(r + 1) * n + i]; wet[(n - 1 - r) * n + i] = wet[(n - 2 - r) * n + i]; }
  for (let j = 0; j < n; j++) for (const r of [1, 0]) { wet[j * n + r] = wet[j * n + r + 1]; wet[j * n + n - 1 - r] = wet[j * n + n - 2 - r]; }
  // the square itself
  const pic = async (s, n) => sharp(`assets/land_${L.id}_${s}.webp`).resize(m, m).removeAlpha().raw().toBuffer(), c0 = await pic('c'), k0 = await pic('m'), B = new Float32Array(m * m * 5), y0 = new Float32Array(m * m), town = new Uint8Array(m * m), pairs = [];
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const u = (i + .5) * R, v = (j + .5) * R, k = at(i, j), y = bi(L.h, NH, u / cell - .5, v / cell - .5), l = L.w[min(NW - 1, v * NW / SIDE | 0) * NW + min(NW - 1, u * NW / SIDE | 0)], e = j * m + i;
    y0[e] = y; if (l > y) w[k] = l; town[e] = G.site.some(p => inside(p, u + from[0], v + from[1])) ? 1 : 0; if (l <= y && !town[e] && i & 1) pairs.push(k, e);
    for (let c = 0; c < 3; c++) B[e * 5 + c] = lin[c0[e * 3 + c]]; B[e * 5 + 3] = k0[e * 3] / 255; B[e * 5 + 4] = k0[e * 3 + 1] / 255;
  }
  const tell = translator(F, B, pairs), c = new Float64Array(5), mean = [0, 0, 0]; for (let p = 1; p < pairs.length; p += 2) for (let t = 0; t < 3; t++) mean[t] += B[pairs[p] * 5 + t] / pairs.length * 2;
  // how the translated picture differs from the land's own, softly: that goes along over the border
  const s = 250 / R, g = m / s, soft = new Float32Array(g * g * 6);
  for (let p = 0; p < pairs.length; p += 2) { const e = pairs[p + 1], t = ((e / m / s | 0) * g + (e % m / s | 0)) * 6; tell(pairs[p], c); for (let q = 0; q < 5; q++) soft[t + q] += B[e * 5 + q] - c[q]; soft[t + 5]++; }
  const off = (u, v, e) => {
    let a = 0, b = 0;
    for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { const t = (clamp((v / s | 0) + y, 0, g - 1) * g + clamp((u / s | 0) + x, 0, g - 1)) * 6; a += soft[t + e]; b += soft[t + 5]; }
    return b > 20 ? a / b : 0;
  };
  const deep = edt(k => !wet[k], n, n), put = k => { for (let t = 0; t < 3; t++) C[k * 5 + t] = byte(c[t]); C[k * 5 + 3] = round(clamp(c[3]) * 255); C[k * 5 + 4] = round(clamp(c[4]) * 255); }, rim = ceil(40 / R), damp = (u, v) => w[at(clamp(u, rim, m - 1 - rim), clamp(v, rim, m - 1 - rim))] > -9e3;
  const along = [t => [t, 0], t => [t, m - 1], t => [0, t], t => [m - 1, t]].map(f => { // how far along each edge of the square the next water is, in metres
    const d = new Float32Array(m).fill(1e5); let s = 1e5;
    for (let t = 0; t < m; t++) d[t] = s = damp(...f(t)) ? 0 : s + R;
    for (let t = m - 1; t >= 0; t--) d[t] = s = min(d[t], s + R);
    return d;
  });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, a = i - o, b = j - o, u = clamp(a, 0, m - 1), v = clamp(b, 0, m - 1), d = hypot(a - u, b - v) * R, e = v * m + u;
    if (!d) { h[k] = y0[e]; for (let t = 0; t < 5; t++) c[t] = B[e * 5 + t]; put(k); continue; }
    const z = at(clamp(u, rim, m - 1 - rim), clamp(v, rim, m - 1 - rim)), sea = w[z] > -9e3, t = 1 - smooth(0, 700, d), y = 1 - smooth(0, 1800, d);
    const next = min(b < 0 ? along[0][u] : b >= m ? along[1][u] : 1e5, a < 0 ? along[2][v] : a >= m ? along[3][v] : 1e5), keep = min(1.2 * next, 120 + 1500 * clamp(fbm((i + u) * KM, (j + v) * KM, 1, 61) + .25)) * (1 + .8 * fbm(i * KM, j * KM, 4, 65, 3));
    if (wet[k] && !sea && d < keep) { h[k] = lev[k] + max(2.1, (y0[e] - lev[k]) * (1 - d / keep)); const l = clamp(2 * v - b, 0, m - 1) * m + clamp(2 * u - a, 0, m - 1); for (let q = 0; q < 5; q++) c[q] = B[l * 5 + q]; put(k); continue; } // the land goes on for a bit
    const bed = q => -1.2 - min(25, deep[q] * R * .06);
    if (wet[k]) { w[k] = lev[k]; h[k] = lev[k] + bed(k); }
    if (sea === (w[k] > -9e3)) h[k] += (y0[e] - (sea ? w[z] + bed(z) : survey(u + o, v + o))) * t;
    tell(k, c); if (blank[k]) for (let q = 0; q < 3; q++) c[q] = mean[q];
    if (L.id === 'carillon') { // woods and heath in patches, like inside
      const p = smooth(-.10, .10, fbm(i * KM, j * KM, 2, 101) + (c[3] - .45) * .3), g = lerp(1.08, .86, p) * (1 + .5 * fbm(i * KM, j * KM, 8, 105, 2)); c[3] = p * .8;
      for (let q = 0; q < 3; q++) c[q] *= g * lerp([1.06, .98, .94][q], [.95, 1.02, .86][q], p);
    }
    if (y > 0) for (let q = 0; q < 5; q++) c[q] = clamp(c[q] + off(u, v, q) * y, q < 3 ? .004 : 0, 1);
    put(k);
  }
  far(L.id, h, w, C); log(L.id, 'with the country around it');
  return { ...L, H: h, V: w, C, B: blunt(h, w) };
}
// the lie of the land without its hills and gullies (everything smaller than about 600 m is gone), a point for every 4 x 4
function blunt(h, w) {
  const n = WN / 4, r = round(80 / R), A = new Float32Array(n * n); for (let k = 0; k < n * n; k++) { const q = ((k / n | 0) * 4 + 2) * WN + (k % n) * 4 + 2; A[k] = max(h[q], w[q]); }
  const line = new Float32Array(n), pass = (o, s) => { let v = 0; for (let i = -r; i <= r; i++) v += A[o + clamp(i, 0, n - 1) * s]; for (let i = 0; i < n; i++) { line[i] = v / (2 * r + 1); v += A[o + min(n - 1, i + r + 1) * s] - A[o + max(0, i - r) * s]; } for (let i = 0; i < n; i++) A[o + i * s] = line[i]; };
  for (let q = 0; q < 2; q++) for (let i = 0; i < n; i++) { pass(i * n, 1); pass(i, n); }
  return A;
}
// the colours as the game shows them from afar
function far(id, h, w, C) {
  const n = WN, { wood, turf, snow, back, eat } = FAR[id], [x0, z0] = PLACE[id].from, c = [0, 0, 0], b = ceil(45 / R), S = snow && new Float32Array(n * n);
  if (snow) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let s = 0; for (const y of [-b, 0, b]) for (const x of [-b, 0, b]) s += h[clamp(j + y, 0, n - 1) * n + clamp(i + x, 0, n - 1)]; S[j * n + i] = s / 9; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, o = k * 5; for (let t = 0; t < 3; t++) c[t] = lin[C[o + t]];
    if (w[k] > h[k]) { for (let t = 0; t < 3; t++) C[o + t] = byte(lerp(back[t], c[t] * .55, exp(-eat[t] * (w[k] - h[k]) * 2.6))); C[o + 3] = C[o + 4] = 0; continue; }
    const l = clamp(i, 1, n - 2) + clamp(j, 1, n - 2) * n, up = 1 / hypot((h[l + 1] - h[l - 1]) / (2 * R), (h[l + n] - h[l - n]) / (2 * R), 1), rock = max(C[o + 4] / 255 * .9, smooth(.80, .60, up)), f = smooth(.1, .5, C[o + 3] / 255 * (1 - rock));
    if (turf) { const l = luma(...c), a = turf[3] * smooth(-.02, .12, (c[1] - c[0]) / (l + .004)) * (1 - C[o + 4] / 255); for (let t = 0; t < 3; t++) c[t] = lerp(c[t], l * turf[t], a); }
    if (f > 0) { const g = grove((i - OUT + .5) * R + x0, (j - OUT + .5) * R + z0); for (let t = 0; t < 3; t++) c[t] = lerp(c[t], lerp(wood[0][t], wood[1][t], g), .8 * f); }
    if (snow && h[k] > 300) {
      const x = i * KM, z = j * KM, y = h[k] + fbm(x, z, 9, 121) * 920 + (h[k] - S[k]) * 24 + fbm(x, z, 64, 131, 2) * 290;
      const s = smooth(snow[0] - snow[1], snow[0] + snow[1], y) * smooth(.55, .74, up + .2 * fbm(x, z, 64, 141, 2)); for (let t = 0; t < 3; t++) c[t] = lerp(c[t], [.80, .83, .88][t], s); C[o + 3] *= 1 - s;
    }
    for (let t = 0; t < 3; t++) C[o + t] = byte(c[t]);
    C[o + 4] = round(255 * clamp(rock));
  }
}

// a picture of polygons as numbers 0..1, drawn round the edges of the world too; pad: points added on every side
async function raster(polys, pad) {
  const w = NX + pad * 2, h = NZ + pad * 2, s = 1000 / R, d = [];
  for (const p of polys) for (const a of [-48, 0, 48]) for (const b of [-32, 0, 32]) d.push('M' + p.map(([x, z]) => `${((x + a) * s + pad).toFixed(1)} ${((z + b) * s + pad).toFixed(1)}`).join('L') + 'Z');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/><g fill="#fff">${d.map(q => `<path d="${q}"/>`).join('')}</g></svg>`; // each on its own: two that run opposite ways would cut holes into one another
  const r = await sharp(Buffer.from(svg), { unlimited: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), o = new Uint8Array(w * h);
  for (let k = 0; k < o.length; k++) o[k] = r.data[k * r.info.channels];
  return o;
}
// how far inside these outlines every point is, in metres; below zero: how far out at sea. The outlines are made ragged
async function shore(polys) {
  const pad = 3000 / R, w = NX + pad * 2, h = NZ + pad * 2, m = await raster(polys, pad), a = edt(k => m[k] < 128, w, h), b = edt(k => m[k] > 127, w, h), o = new Float32Array(N);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const x = (i + .5) * KM, z = (j + .5) * KM, dx = fbm(x, z, 1, 1) * 900 + fbm(x, z, 4, 11, 3) * 260, dz = fbm(x, z, 1, 5) * 900 + fbm(x, z, 4, 15, 3) * 260;
    const k = round(clamp(j + pad + dz / R, 0, h - 1)) * w + round(clamp(i + pad + dx / R, 0, w - 1)); o[j * NX + i] = (a[k] - b[k]) * R;
  }
  return o;
}
// for every point near a river of COAST: how far from its middle, half its width there, and how high the water is
function streams() {
  const o = new Float32Array(N * 3), reach = ceil(1400 / R), S = 1000 / R; for (let k = 0; k < N; k++) o[k * 3] = 1e9;
  for (const [w0, w1, y0, y1, p] of COAST.rivers) {
    const at = []; for (let i = 1; i < p.length; i++) { const [a, b] = p[i - 1], [c, d] = p[i], n = ceil(hypot(c - a, d - b) * 32); for (let t = 0; t < n; t++) at.push([lerp(a, c, t / n) * S, lerp(b, d, t / n) * S]); }
    for (let r = 0; r < 60; r++) for (let i = 1; i < at.length - 1; i++) for (const e of [0, 1]) at[i][e] = at[i][e] * .5 + (at[i - 1][e] + at[i + 1][e]) * .25; // rounder bends
    at.forEach(([x, z], i) => {
      const t = i / at.length, hw = lerp(w0, w1, t) / 2 * (1 + .5 * fbm(x / S, z / S, 4, 95)), y = lerp(y0, y1, t);
      for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
        const q = floor(x) + a, r = floor(z) + b, k = (mod(r, NZ) * NX + mod(q, NX)) * 3, d = hypot(q + .5 - x, r + .5 - z) * R;
        if (d - hw < o[k] - o[k + 1]) { o[k] = d; o[k + 1] = hw; o[k + 2] = y; }
      }
    });
  }
  return o;
}

// ---- the whole world on one grid: h ground or bed, w level of the water or DRY, C colour, woods and rock as in around(), town: a house stands there, who: 1 a land's own square, 5 New Meridian's ground
const near = (v, m) => mod(v + m / 2, m) - m / 2;
const ROCK = [[.170, .150, .132], [.080, .084, .092], [.400, .390, .350], [.135, .102, .072]]; // the islands' rocks: granite, slate, chalk, brown
// what is under foot at a place of New Meridian (its own metres): height, and colour with woods and rock into c; or null
function meridian(x, z, c) {
  let y = null;
  if (abs(x) < 1300 && abs(z) < 3000 || abs(z) < 3200 && x >= 1300 && x < 2720) {
    y = onLand(x, z) ? terrain(x, z) : -12;
    const p = x > PARK.x0 && x < PARK.x1 && z > PARK.z0 && z < PARK.z1; (p ? [.040, .060, .022, .5, 0] : [.105, .102, .095, 0, 0]).forEach((v, t) => { c[t] = v; });
  }
  const q = isleAt(x, z);
  if (q && !(y > 0)) {
    y = q.at(x, z); const k = (clamp(round((z - q.z0) / q.c), 0, q.nz - 1) * q.nx + clamp(round((x - q.x0) / q.c), 0, q.nx - 1)) * 2, g = q.W[k], way = q.W[k + 1], n = .8 + .4 * noise1(x / 1000, z / 1000, 40, 7);
    for (let t = 0; t < 3; t++) c[t] = lerp(g > 0 ? lerp([.330, .285, .205][t], [.058, .080, .028][t] * n, g) : lerp([.330, .285, .205][t], ROCK[q.rock ?? 0][t] * n, -g), [.24, .22, .19][t], way * .8);
    c[3] = max(0, g) * .25; c[4] = max(0, -g);
  }
  return y;
}
async function build() {
  const land = []; for (const id of LANDS) land.push(await around(await readLand(id))); // one after the other: each needs a lot of memory
  const e1 = await shore(COAST.main), e2 = await shore(COAST.moors), rv = streams(); log('coasts and rivers');
  const h = new Float32Array(N), w = new Float32Array(N).fill(DRY), C = new Uint8Array(N * 5), town = new Uint8Array(N), who = new Uint8Array(N), half = SQ / 2, wide = WN / 2, c = new Float64Array(5), back = [0, 0, 0], eat = [0, 0, 0], at = [0, 0, 0, 0], G = [0, 0, 0, 0], D = [0, 0, 0, 0], way = [0, 0, 0, 0];
  const mid = LANDS.map(id => PLACE[id].at.map(v => v / R + half)), M5 = PLACE.meridian, rav = land[3], sheet = (L, x, z) => (floor((z - PLACE[L.id].at[1]) / R) + OUT) * WN + floor((x - PLACE[L.id].at[0]) / R) + OUT;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, X = (i + .5) * KM, Z = (j + .5) * KM, m5 = hypot(max(0, abs(near(X - 7, 48)) - 7), max(0, abs(near(Z - 23, 32)) - 7)) * 1000 - 350; // New Meridian lies in the open sea
    let e = min(max(e1[k], e2[k]), m5); const cont = smooth(-300, 500, e1[k]), moor = smooth(-700, 200, e2[k]); let sw = 0, sc = 0, ss = 0, bh = 0, bt = 0, bb = 0, dm = 1e9, top = 0, tw = DRY, th = 0; // bh ground or bed, bt what is to be seen, bb the lie of the land
    for (let n = 0; n < 4; n++) way[n] = fbm(X, Z, 1, 230 + n * 10, 3) * 9;
    let sb = 1e-11, dry = 1; c.fill(0); for (let t = 0; t < 3; t++) { back[t] = [.013, .029, .031][t] * sb; eat[t] = .5 * sb; }
    for (let n = 0; n < 4; n++) {
      let a = near(i - mid[n][0], NX), b = near(j - mid[n][1], NZ); const F = FAR[LANDS[n]], d = hypot(max(0, abs(a + .5) - half), max(0, abs(b + .5) - half)) * R, gb = (n < 3 ? 1 : 1 - smooth(300, 1200, d)) / (d + 200) ** 3; // d: from the square. The Vahini's mud does not reach the ocean
      sb += gb; for (let t = 0; t < 3; t++) { back[t] += F.back[t] * gb; eat[t] += F.eat[t] * gb; }
      if (!n && a < 2 - wide) a = max(3 - wide, -WN - 1 - a); // Carillon's islands go on mirrored, far out in the ocean
      if (abs(a + .5) > wide - 1 || abs(b + .5) > wide - 1) continue;
      const q = (b + wide) * WN + a + wide, L = land[n], g = d ? 1 / (d + 30) ** 2.5 * exp(way[n] * smooth(0, 900, d) * smooth(2600, 1700, d)) * (n ? cont * (1 - smooth(7000, 8900, d)) : moor) + 1e-14 * (3000 / (d + 30)) ** 4 : 1e9;
      at[n] = q; G[n] = g; D[n] = d; if (L.V[q] > -9e3) dry = 0;
      sw += g; bh += L.H[q] * g; bt += max(L.H[q], L.V[q]) * g; if (d) bb += bi(L.B, WN / 4, (a + wide) / 4, (b + wide) / 4) * g; if (abs(L.V[q] - SEA) < .5) ss += g; if (d < dm) dm = d; if (g > top) { top = g; tw = L.V[q]; th = L.H[q]; }
    }
    for (let n = 0; n < 4; n++) if (G[n]) { // colours: one land or the other, and no straight line where they meet
      const d = D[n], f = dry && d < 2600 ? smooth(0, 500, d) * smooth(2600, 1700, d) : 0, g = (f ? G[n] * exp((fbm(X, Z, 1, 200 + n * 10) * 22 + fbm(X, Z, 11, 206 + n * 10, 3) * 10) * f) : G[n]) ** 2, q = at[n] * 5, S = land[n].C;
      sc += g; for (let t = 0; t < 5; t++) c[t] += S[q + t] * g; G[n] = 0;
    }
    if (sw) { bh /= sw; bt /= sw; bb /= sw; for (let t = 0; t < 5; t++) c[t] = t < 3 ? lin[round(c[t] / sc)] : c[t] / sc / 255; } for (let t = 0; t < 3; t++) { back[t] /= sb; eat[t] /= sb; }
    let y = bh, lv = tw > -9e3 && (abs(tw - SEA) > .5 || bh < SEA) ? tw : DRY, old = lv; // old: there the colour is that of water already
    if (dm > 0) {
      if (lv < -9e3 && bh < SEA && ss > sw * .5) old = lv = SEA; // where one sea fades into another
      // mountains come down to the coast: the lie of the land does, their ridges and gullies stay and run out into the sea
      if (bh > 5 && m5 > 0) e = max(e, 380 - dm * .8);
      const f = e > 0 ? max(smooth(0, 2600, e), e * e / (e * e + dm * dm)) : 0;
      if (lv < -9e3 || abs(lv - SEA) > .5) {
        y = bb * f + (bh - bb) * lerp(.45, 1, f) + (e < 0 ? e * .25 : 0);
        if (lv > -9e3 && th - y > 3) { lv = old = DRY; y = bb * f + (bt - bb) * lerp(.45, 1, f); [.085, .100, .036, .15, 0].forEach((v, t) => { c[t] = v; }); } // no lake hangs on a slope
      }
      if (lv < -9e3 && e > 0) y = lerp(y, max(y, .4 + 2.4 * smooth(0, 300, e)), (1 - smooth(900, 1800, e)) * smooth(0, 900, dm));
      if (X > 46 && X < 47.6 && Z > 14.6 && Z < 31 && e > -20) { // hills along Ravipura's coast: two pieces of its Buttes, one after the other, as large as they are
        const a = X - 46 - .62 * clamp(.5 + 1.9 * fbm(X, Z, 1, 311, 3)), b = Z - 15, q = sheet(rav, (36.9 + min(b, 8.6)) * 1000, (17.3 + a) * 1000), r = sheet(rav, (43.6 - max(0, b - 7)) * 1000, (21.2 + a) * 1000), v = smooth(7.2, 8.4, b), f = smooth(0, .4, a) * smooth(-20, 380, e) * smooth(14.6, 15.6, Z) * smooth(31, 29.6, Z);
        y += max(0, lerp(rav.H[q], rav.H[r], v)) * .75 * f; if (f > .02) old = lv = DRY;
        const s = smooth(0, .45, a), o = v > .5 ? r : q; for (let t = 0; t < 5; t++) c[t] = lerp(c[t], t < 3 ? lin[rav.C[o * 5 + t]] : rav.C[o * 5 + t] / 255, s);
      }
      if (e < 0 && (lv > -9e3 || y < 4 || e < -260)) { y = lerp(y, min(y, -3 - smooth(0, 900, -e) * 26), smooth(0, 60, dm)); lv = SEA; } else if (lv < -9e3 && y < SEA && bh > SEA && e < 1500) lv = SEA;
      const d = rv[k * 3], hw = rv[k * 3 + 1], b = rv[k * 3 + 2];
      if (d < 1400 && (lv < -9e3 || lv > b + 1)) { // a valley as deep as the river needs it, and its banks
        const l = b + .8 + max(0, d - hw) * lerp(.10, .42, smooth(0, 500, d - hw)) * (1 + 1.5 * fbm(X, Z, 2, 271)); if (y > l) y = lerp(l, y, smooth(60, 1300, d - hw)); if (d > hw) y = lerp(max(y, b + .8), y, smooth(hw + 60, hw + 400, d)); else { lv = b; y = b - .5 - 5 * (1 - (d / hw) ** 2); }
      }
      const y5 = X < 14 && Z > 16 && Z < 30 ? meridian(X * 1000 - M5.at[0] + M5.from[0], Z * 1000 - M5.at[1] + M5.from[1], c) : null; if (y5 !== null) { y = y5; lv = y < SEA ? SEA : DRY; old = DRY; who[k] = 5; }
    } else who[k] = 1;
    h[k] = y; w[k] = lv > y ? lv : DRY;
    if (w[k] > -9e3) { // the light has a longer way here than in the picture
      const m = lv - y - (old > -9e3 ? max(0, old - bh) : 0); if (m > 0) for (let t = 0; t < 3; t++) c[t] = lerp(back[t], c[t] * (old > -9e3 ? 1 : .5), exp(-eat[t] * m * 2.6)); c[3] = c[4] = 0;
    }
    for (let t = 0; t < 5; t++) C[k * 5 + t] = t < 3 ? byte(c[t]) : round(255 * clamp(c[t]));
  }
  // a lake is held by its shore
  const r = round(400 / R); for (let k = 0; k < N; k++) if (w[k] > SEA + .5 && !who[k]) { const i = k % NX, j = k / NX | 0; let low = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = mod(j + b, NZ) * NX + mod(i + a, NX); low ||= w[q] < -9e3 && h[q] < w[k] + .3; }
    if (low) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const q = mod(j + b, NZ) * NX + mod(i + a, NX), y = w[k] + .5 - .32 * R * hypot(a, b); if (!who[q] && w[q] < -9e3 && h[q] < y) h[q] = y; } }
  log('one world'); return { land: land.map(({ id, ways, homes }) => ({ id, ways, homes })), h, w, C, town, who };
}

// ---- the five cities, built like the game builds them: their roofs in the picture, boxes for what stands there, lamps
// A box: x, z (metres in the world), foot (200 m added, 5 cm steps), width, depth (25 cm), height (6.25 cm), the angle of its width (high byte, half a turn) with how much of the wall is window (low byte, 128: a wall of glass),
// and the colour of its walls (5 6 5 bits, square root of the light). A lamp is a box without width: its depth is how bright it is
const box = (B, x, z, y, w, d, h, a, win, c) => B.push(...[mod(round(x), W), mod(round(z), H), (y + 200) * 20, w * 4, d * 4, h * 16, (floor(mod(a, Math.PI) / Math.PI * 255.99) << 8) + win, pack(c)].map(v => clamp(round(v), 0, 65535)));
const pack = c => { const [r, g, b] = c.map(v => sqrt(clamp(v))); return (round(r * 31) << 11) + (round(g * 63) << 5) + round(b * 31); };
const WARM = [[1, .56, .22], [1, .66, .34], [1, .78, .52], [.86, .90, 1]]; // lamps: sodium, two warm whites, cold white
async function cities(M) {
  // the lands' code asks the page for its files: here it gets them from the folder
  globalThis.document = { getElementById: () => null, baseURI: 'http://127.0.0.1/' }; globalThis.fetch = async u => new Response(fs.readFileSync('assets/' + String(u).split('assets/')[1]));
  const { Land } = await import('../src/world/lands/land.js'), { landPlan } = await import('../src/world/lands/cityplan.js'), { LandCity } = await import('../src/world/lands/landcity.js'), { marksOf } = await import('../src/world/lands/marks.js');
  const { City, L: NAMES } = await import('../src/world/city.js'), { MATERIALS } = await import('../src/world/lands/index.js'), wall = [];
  for (const n of [...Object.keys(NAMES), ...MATERIALS]) { const f = `assets/${n}_c.webp`, s = fs.existsSync(f) ? await sharp(f).resize(64, 64).removeAlpha().raw().toBuffer() : null; wall.push([0, 1, 2].map(t => { let v = 0; if (s) for (let k = 0; k < 4096; k++) v += lin[s[k * 3 + t]] / 4096; return s ? v : .3; })); }
  const out = { big: [], small: [] }; M.light = new Float32Array(N);
  for (const id of ['meridian', ...LANDS]) {
    const L = M.land.find(l => l.id === id), { at, from } = PLACE[id], X = x => x - from[0] + at[0], Z = z => z - from[1] + at[1], K = (x, z) => mod(floor(Z(z) / R), NZ) * NX + mod(floor(X(x) / R), NX), city = L ? Object.assign(new LandCity(landPlan(id, await new Land(id).load())), { marks: marksOf(id) }) : new City(makePlan());
    // every part of a house remembers the wall it was given
    let last = 0, main = 0; const { rec, tier, prism } = city; city.rec = function (o) { return last = rec.call(this, o); }; city.tier = function (p, a, b, r, o) { last = r; main++; const q = tier.call(this, p, a, b, r, o); main--; return q; }; city.prism = function (...a) { return Object.assign(prism.apply(this, a), { rc: last, main }); };
    city.build(); const tone = r => { const q = city.recs[r], t = q[6], m = wall[q[4]] ?? [.3, .3, .3]; return [16, 8, 0].map((s, e) => m[e] * ((t >> s & 255) / 255) ** 2); }, glass = r => { const q = city.recs[r]; return q[2] === 2 || q[2] === 3 ? 128 + 90 : clamp(round(q[8] * q[9] * 127), 0, 127); };
    const cells = new Map(), B = [], S = [], parts = city.b.map(() => []); for (const p of city.prisms) if (p.b >= 0) parts[p.b].push(p);
    const fit = p => { // the box round an outline, turned like its longest side and as large as the outline is
      let l = 0, ux = 1, uz = 0, area = 0; p.forEach(([x, z], i) => { const [a, c] = p[(i + 1) % p.length], d = hypot(a - x, c - z); area += x * c - a * z; if (d > l) { l = d; ux = (a - x) / d; uz = (c - z) / d; } });
      const U = p.map(([x, z]) => x * ux + z * uz), V = p.map(([x, z]) => z * ux - x * uz), u0 = min(...U), u1 = max(...U), v0 = min(...V), v1 = max(...V), u = (u0 + u1) / 2, v = (v0 + v1) / 2, s = sqrt(clamp(abs(area) / 2 / max(1, (u1 - u0) * (v1 - v0)), .3, 1));
      return { x: u * ux - v * uz, z: u * uz + v * ux, w: (u1 - u0) * s, d: (v1 - v0) * s, a: Math.atan2(uz, ux), area: abs(area) / 2, ux, uz, u0, u1, v0, v1 };
    };
    const list = []; for (const [n, b] of city.b.entries()) {
      const o = Object.assign(fit(b.p), { b, n, h: b.h }); if (!(o.area > 12) || !(o.h > 2)) continue; list.push(o); const q = parts[n].find(p => p.main) ?? parts[n][0]; o.c = q ? tone(q.rc) : [.2, .19, .17]; o.g = q ? glass(q.rc) : 30;
      for (const C of [40, 110]) { const k = C * 1e8 + floor(o.x / C + 5e3) * 1e4 + floor(o.z / C + 5e3), t = cells.get(k) ?? { C, x: 0, z: 0, h: 0, area: 0, a: o.a, c: [0, 0, 0], g: 0, r: 0 }; t.x += o.x * o.area; t.z += o.z * o.area; t.h += o.h * o.area; t.area += o.area; t.g += o.g % 128 * o.area; o.c.forEach((v, e) => { t.c[e] += v * o.area; }); if (o.area > t.r) { t.r = o.area; t.a = o.a; } cells.set(k, t); o['k' + C] = t; }
      // its roof in the picture
      const f = .72 + .7 * hash(n, 3, 7), roof = o.h > 45 ? [.16, .16, .16] : id === 'ravipura' ? [.30, .21, .14] : id === 'valdorne' ? [.13, .075, .055] : id === 'carillon' ? [.082, .072, .068] : id === 'hanlu' ? [.17, .175, .17] : [.12, .112, .102];
      for (let u = o.u0 + R / 4; u < o.u1; u += R / 2) for (let v = o.v0 + R / 4; v < o.v1; v += R / 2) { const x = u * o.ux - v * o.uz, z = u * o.uz + v * o.ux; if (inside(b.p, x, z)) { const k = K(x, z); if (M.town[k] < 5) for (let t = 0; t < 3; t++) M.C[k * 5 + t] = byte(lerp(lin[M.C[k * 5 + t]], (roof[t] * .75 + o.c[t] * .25) * f, M.town[k] ? .4 : .7)); M.C[k * 5 + 3] *= .4; M.C[k * 5 + 4] *= .3; M.town[k]++; } }
    }
    // whatever stands higher than its surroundings, one by one and with its steps; the rest in heaps of 40 metres, for phones of 110
    const rank = list.map(o => [(o.h - o.k110.h / o.k110.area * .85 - 6) * sqrt(min(o.area, 900)) + max(0, o.h - 45) * 20, o]).filter(([v]) => v > 40).sort((a, b) => b[0] - a[0]).slice(0, 3600).map(v => v[1]);
    for (const [n, o] of rank.entries()) {
      const p = parts[o.n].filter(p => p.y1 - p.y0 >= 3 && !p.soft).map(p => ({ ...fit(p.poly), p })).filter(q => min(q.w, q.d) >= 3.5).sort((a, b) => (b.p.y1 - b.p.y0) * b.area - (a.p.y1 - a.p.y0) * a.area), put = (T, l) => { for (const q of l) box(T, X(q.x), Z(q.z), q.p.y0 < 4 ? -6 : q.p.y0, q.w, q.d, q.p.y1 - (q.p.y0 < 4 ? -6 : q.p.y0), q.a, glass(q.p.rc), tone(q.p.rc)); };
      if (!p.length) p.push({ ...o, p: { y0: 0, y1: o.h, rc: 0 } }); put(B, p.slice(0, 6)); if (n < 700) put(S, p.slice(0, 2)); // the foot goes into the ground
      for (const k of n < 700 ? [o.k40, o.k110] : [o.k40]) { k.area -= o.area; k.h -= o.h * o.area; k.x -= o.x * o.area; k.z -= o.z * o.area; k.g -= o.g % 128 * o.area; o.c.forEach((v, e) => { k.c[e] -= v * o.area; }); }
    }
    for (const c of cells.values()) if (c.area > c.C * c.C * .05) { const s = min(c.C * .94, sqrt(c.area) * 1.1), y = c.h / c.area; box(c.C === 40 ? B : S, X(c.x / c.area), Z(c.z / c.area), -6, s, s, y * .95 + 6, c.a, round(c.g / c.area), c.c.map(v => v / c.area)); }
    // lamps: along the streets, a little above the roofs so that they are seen from afar, at the houses in the country, and red ones on the towers
    const lamp = [], Y = (x, z) => { const k = K(x, z); return max(M.h[k], M.w[k]); }; let far = 0;
    for (const r of city.plan.roads) for (let s = 12 + (far++ % 5) * 5, n = 0; s < r.l; s += 36, n++) { const e = (n & 1 ? 1 : -1) * (r.w / 2 - .6), x = r.ax + r.ux * s - r.uz * e, z = r.az + r.uz * s + r.ux * e, q = cells.get(40 * 1e8 + floor(x / 40 + 5e3) * 1e4 + floor(z / 40 + 5e3)), v = hash(far, 5, 1); lamp.push([x, max(Y(x, z) + 8, q?.area > 80 ? q.h / q.area + 1 : 0), z, (r.w > 16 ? 1.25 : r.w > 9 ? 1 : .6) * (.75 + .5 * hash(n, far, 2)), WARM[r.w > 16 ? v > .7 ? 2 : 1 : v > .92 ? 3 : v > .5 ? 1 : 0]]); }
    const town = lamp.length; for (const o of rank) if (o.h > 120 && min(o.w, o.d) > 8) lamp.push([o.x, o.h + 3, o.z, 1.1, [1, .03, .015]]);
    if (L) { for (const [x, z] of L.homes) if (hash(x | 0, z | 0, 1) > .5) lamp.push([x, Y(x, z) + 5, z, .35 + .5 * hash(z | 0, x | 0, 6), WARM[1 + (hash(x | 0, 9, z | 0) * 2 | 0)]]); for (const v of GEO[id].villages) for (let i = 0; i < v.n * 2; i++) { const a = i * 2.4, q = sqrt((i + .5) / v.n / 2) * 170, x = v.x + cos(a) * q, z = v.z + sin(a) * q; lamp.push([x, Y(x, z) + 6, z, .5 + .5 * hash(i, 3, 3), WARM[1]]); } }
    else for (const q of ISLES) for (let i = 0; i < 14; i++) { const a = i * 2.4, r = sqrt((i + .5) / 14) * (q.x1 - q.x0) * .3, x = q.x + cos(a) * r, z = q.z + sin(a) * r; if (q.at(x, z) > 0) lamp.push([x, q.at(x, z) + 5, z, .5, WARM[1]]); }
    const share = max(1, town / 9000); lamp.forEach(([x, y, z, l, c], n) => { M.light[K(x, z)] += l * R; const d = min(255, l * 128) / 4; if (n >= town || hash(n, 7, 4) * share < 1) box(B, X(x), Z(z), y, 0, d, 0, 0, 0, c); if (n >= town ? n % 2 < 1 || c[1] < .1 : hash(n, 7, 4) * share < .27) box(S, X(x), Z(z), y, 0, d * 1.6, 0, 0, 0, c); });
    const some = (A, big) => { let n = 0; for (let k = 3; k < A.length; k += 8) n += A[k] > 0 === big ? 1 : 0; return n; }; log(' ', id, city.b.length, 'buildings,', rank.length, 'one by one; boxes', some(B, true), 'lamps', some(B, false), '; phones', some(S, true), some(S, false)); out.big.push(Uint16Array.from(B)); out.small.push(Uint16Array.from(S));
  }
  return out;
}

// ---- what the game loads to show the world beyond the present land
async function files(M, boxes) {
  const q = Buffer.alloc(N * 3), raw = { raw: { width: NX, height: NZ, channels: 3 } }; for (let k = 0; k < N; k++) for (let e = 0; e < 3; e++) q[k * 3 + e] = min(248, M.C[k * 5 + e]);
  for (const [f, s, Q] of [['world_c', 4096, 80], ['world_cs', 2048, 76]]) await sharp(q, raw).resize(s, s, { fit: 'fill' }).webp({ quality: Q, effort: 6 }).toFile(`${DIR}/${f}.webp`);
  // woods, rock, and how bright the ground is at night
  const g = NX / 2, m = NZ / 2, l = Buffer.alloc(g * m); for (let j = 0; j < m; j++) for (let i = 0; i < g; i++) { const k = j * 2 * NX + i * 2; l[j * g + i] = round(255 * clamp((M.light[k] + M.light[k + 1] + M.light[k + NX] + M.light[k + NX + 1]) * .06)); }
  const glow = await sharp(l, { raw: { width: g, height: m, channels: 1 } }).blur(28 / R).resize(NX, NZ).toColourspace('b-w').raw().toBuffer(); for (let k = 0; k < N; k++) { q[k * 3] = M.C[k * 5 + 3]; q[k * 3 + 1] = M.C[k * 5 + 4]; q[k * 3 + 2] = glow[k]; }
  await sharp(q, raw).resize(1536, 1024, { fit: 'fill' }).webp({ quality: 84, effort: 6 }).toFile(DIR + '/world_m.webp');
  // heights of what is to be seen, ground or water, as the error of a guess from three neighbours; one bit for each point that is water
  for (const [f, n, step, B] of [['world', 3072, .25, boxes.big], ['world_s', 1536, .5, boxes.small]]) {
    const s = NX / n, m = NZ / s, Q = new Int32Array(n * m), hi = Buffer.alloc(n * m), lo = Buffer.alloc(n * m), wet = Buffer.alloc(n * m / 8); let deep = 1e9; for (let k = 0; k < N; k++) deep = min(deep, max(M.h[k], M.w[k])); deep = floor(deep);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      let y = 0, t = 0; for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const k = (j * s + b) * NX + i * s + a; y += max(M.h[k], M.w[k]); t += M.w[k] > -9e3 ? 1 : 0; }
      const k = j * n + i; Q[k] = round((y / s / s - deep) / step); if (t * 2 > s * s) wet[k >> 3] |= 1 << (k & 7);
      const p = (i ? Q[k - 1] : 0) + (j ? Q[k - n] : 0) - (i && j ? Q[k - n - 1] : 0), e = Q[k] - p, z = (e << 1 ^ e >> 31) & 65535; hi[k] = z >> 8; lo[k] = z & 255;
    }
    let head = JSON.stringify({ w: n, h: m, lo: deep, step, boxes: B.map(b => b.length / 8) }); head = head.padEnd(ceil((head.length + 4) / 4) * 4 - 4); const len = Buffer.alloc(4); len.writeUInt32LE(head.length);
    fs.writeFileSync(`${DIR}/${f}.bin`, zlib.deflateSync(Buffer.concat([len, Buffer.from(head), ...B.map(b => Buffer.from(b.buffer)), hi, lo, wet]), { level: 9 }));
  }
}

// ---- the chart, in the colours of the lands' charts: hills lit from the north-west, darker under trees, grey where it is bare, quiet water
async function chart(M) {
  const D = Buffer.alloc(N * 3), K = (i, j) => mod(j, NZ) * NX + mod(i, NX);
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, o = k * 3; if (M.w[k] > -9e3) { D[o] = 14; D[o + 1] = 25; D[o + 2] = 33; continue; }
    const s = clamp(.92 + (M.h[K(i - 1, j - 1)] - M.h[K(i + 1, j + 1)]) / R * -.34, .38, 1.75), t = M.C[k * 5 + 3] / 255, r = M.C[k * 5 + 4] / 255, up = clamp(M.h[k] / 1400) * 26;
    D[o] = (35 + r * 26 - t * 9 + up) * s; D[o + 1] = (44 + r * 20 + t * 5 + up) * s; D[o + 2] = (45 + r * 27 - t * 9 + up * 1.15) * s;
  }
  // towns, roads and rails on top
  const S = [], P = (id, p) => { const { at, from } = PLACE[id]; return p.map(([x, z]) => `${((x - from[0] + at[0]) / R).toFixed(2)} ${((z - from[1] + at[1]) / R).toFixed(2)}`).join('L'); };
  const area = (id, l, c) => S.push(`<path fill="${c}" d="${l.map(p => 'M' + P(id, p) + 'Z').join('')}"/>`), line = (id, p, c, w, dash = '') => S.push(`<path fill="none" stroke="${c}" stroke-width="${(w / R).toFixed(2)}" stroke-linejoin="round" ${dash && `stroke-dasharray="${dash}"`} d="M${P(id, p)}"/>`);
  for (const L of M.land) {
    const G = GEO[L.id]; area(L.id, G.site, '#212b33');
    for (const v of G.villages) for (let i = 0; i < v.n; i++) { const a = i * 2.4, q = sqrt((i + .5) / v.n) * 150, x = v.x + cos(a) * q, z = v.z + sin(a) * q; area(L.id, [[[x - 9, z - 9], [x + 9, z - 9], [x + 9, z + 9], [x - 9, z + 9]]], '#33414c'); }
    for (const y of L.ways) line(L.id, y.p, y.kind === 'road' ? '#77858d' : '#c9b48a', y.kind === 'road' ? 24 : 18, y.kind === 'road' ? '' : `${47 / R} ${28 / R}`);
  }
  const plan = makePlan(7), lump = (a, b, c, d) => Array.from({ length: 24 }, (_, i) => [a + cos(i * .2618) * c, b + sin(i * .2618) * d]);
  area('meridian', plan.blocks.map(b => b.poly), '#26313a'); area('meridian', [[[PARK.x0, PARK.z0], [PARK.x1, PARK.z0], [PARK.x1, PARK.z1], [PARK.x0, PARK.z1]]], '#20352b'); area('meridian', LAKE.map(([a, b, c, d]) => lump(a, b, c, d)), '#0d161b');
  const all = await sharp(D, { raw: { width: NX, height: NZ, channels: 3 } }).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${NX}" height="${NZ}">${S.join('')}</svg>`) }]).raw().toBuffer({ resolveWithObject: true });
  await sharp(all.data, { raw: all.info }).resize(3072, 2048).webp({ quality: 84, effort: 6 }).toFile(DIR + '/world.webp');
}

const M = await build(); await chart(M); await files(M, await cities(M));
log(['world.bin', 'world_s.bin', 'world_c.webp', 'world_cs.webp', 'world_m.webp', 'world.webp'].map(f => `${f} ${fs.statSync(`${DIR}/${f}`).size / 1024 | 0} KB`).join(', '));
