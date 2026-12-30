// One model of the whole world, 48 x 32 km, laid out like src/world/atlas.js. Three steps, to be done again whenever a land, src/world/lands/earth.js or a picture of the ground changes:
//   node tools/build-world.mjs wide    what lies around the four lands, dressed like the lands themselves   -> <RAW>/world/<land>_*.bin, and _look.jpg to see it (about six minutes, 4 GB of memory)
//   node tools/shoot-land.mjs          the game paints all of it, seen from far above                       -> <RAW>/world/<land>.bin
//   node tools/build-world.mjs         puts the world together (about five minutes; STEP=31.25 for a quick look, OUT=<folder>: not into assets/)
// The five squares come from the lands' own files. What lies between and around them is the real country around the measured places, faded into one another, with a coast
// where COAST wants one. That country is fetched once, with the numbers of raw/land/<id>/from.json (RAW=<folder>: where the raw material is, if not in raw/):
//   node tools/fetch-land.mjs <id>_wide <lat> <lon> 32 <turn> 14 14 3072 4096
// -> assets/world.webp                  the chart for the giant map, in the colours of the lands' charts (LandMap)
//    assets/world_c.webp, world_cs.webp what the ground looks like from far away, squeezed into a square; the small one is for phones
//    assets/world_m.webp                woods (red), bare rock or farmland (green: above or below the middle), how bright the ground is at night (blue)
//    assets/world.bin, world_s.bin      heights, what is water, the houses of the five cities as boxes, their lamps: read by src/world/horizon.js. The small one is for phones
import fs from 'node:fs';
import zlib from 'node:zlib';
import sharp from 'sharp';
import { PLACE, SIDE, W, H } from '../src/world/atlas.js';
import { GEO, NC, NH, NM, NW, SEA, SPAN } from '../src/world/lands/geo.js';
import { hash2 } from '../src/core/util.js';
import { LAYOUT, farm } from '../src/world/lands/earth.js';
import { makePlan, onLand, terrain, PARK, LAKE, ISLET } from '../src/world/plan.js';
import { ISLES, isleAt } from '../src/world/isles.js';
import { BRIDGES } from '../src/world/landmarks.js';

const { min, max, abs, floor, ceil, round, hypot, cos, sin, sqrt, exp } = Math;
const R = +(process.env.STEP ?? 7.8125), NX = W / R, NZ = H / R, N = NX * NZ, KM = R / 1000; // metres per point, and how many points
const SQ = SIDE / R, OUT = 9000 / R, WN = SQ + 2 * OUT, RAW = process.env.RAW ?? 'raw', DIR = process.env.OUT ?? 'assets';
// a land's square; how far the country around it reaches on every side; both together
const LANDS = ['carillon', 'valdorne', 'hanlu', 'ravipura'], DRY = -1e4;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), lerp = (a, b, t) => a + (b - a) * t, mod = (v, m) => ((v % m) + m) % m;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// ---- where there may be land. Kilometres in the world; a polygon may hang over the edge, the world is round
const COAST = {
  main: [
    // Valdorne, the ground between it, Hanlu and Ravipura, and Ravipura's own coast towards New Meridian
    [[23.2, -1.2], [24.6, -1.5], [27, -1.3], [30, -1.6], [31.3, -2.6], [31, -4], [36, -4], [46, -2.6], [47.2, -3.2], [47.1, -1.9], [45.7, -1.1], [44.2, -.7], [42.9, .2], [42.3, 1.6], [42.2, 3.4],
      [41.6, 5], [42.1, 6.6], [43, 7.8], [42.8, 9.4], [42.4, 10.6], [43, 12], [43.6, 13.2], [44.6, 13.9], [45.9, 14.1], [47.1, 14.7], [47.6, 15.9], [47, 16.9], [46.75, 17.7], [47.5, 18.6],
        [47.55, 19.6],
      [46.85, 20.5], [47.3, 21.4], [47.6, 22.6], [46.8, 23.6], [46.7, 24.5], [47.5, 25.4], [47.3, 26.5], [46.75, 27.4], [47.55, 28.5], [47.2, 29.6], [47.7, 30.6], [46.8, 31.4], [40, 31], [30, 28],
        [29.3, 22], [29.6, 17], [23, 17], [15.5, 17], [15.2, 15.9],
      [17, 15.1], [20.5, 15.25], [22.2, 14.9], [22.9, 13.9], [22.35, 12.9], [22.2, 11.7], [22.35, 10.6], [22.9, 9.7], [23.55, 9], [23.6, 8.2], [22.9, 7.4], [22.5, 6.4], [22.75, 5.4], [22.45, 4.2],
      [22.3, 3], [22.6, 1.8], [22.35, .6], [22.7, -.5]],
    // Hanlu's own coast
    [[15.3, 15.5], [14.4, 16.3], [14.7, 17.1], [15.6, 17.7], [15.1, 18.5], [14.35, 19.1], [14.5, 20], [15.4, 20.7], [15.5, 21.3], [14.7, 22], [14.5, 30.3], [22, 30.9], [30.6, 30.4], [31, 24],
      [31, 16]]],
  // Carillon with the islands around it, the way they are
  moors: [
    [[46.4, .2], [46, 6], [46.6, 11.5], [48.5, 13.9], [52, 14.2], [56, 14.9], [58.4, 15.2], [61, 14.9], [66, 15], [70.7, 14.8], [70.7, -.6], [68, -.9], [64, -.7], [60, -1.1], [56.5, -.7], [52, -.4]]],
  // rivers go on beyond the squares: width at both ends in metres, height of the water at both ends, the way. A lake is a short wide one
  rivers: [
    [3, 330, SEA, SEA, [[31.6, 16.2], [31.45, 16.9], [31.1, 17.7], [30.95, 18.8], [31.2, 20.2], [31, 21.4], [31.4, 22.1], [32, 22.45]]],
    [330, 420, SEA, SEA, [[45.29, 30], [45.62, 30.5], [45.7, 31], [46.05, 31.5], [46.1, 32.2]]],
    [46, 60, -81, -81, [[24, 11.43], [23.85, 11.4], [23.72, 11.5]]], [90, 340, -81, -81, [[23.7, 10.42], [23.67, 10.62], [23.62, 10.85], [23.6, 11.15]]],
      [340, 420, -81, -81, [[23.6, 11.1], [23.57, 11.3], [23.58, 11.55]]],
    [420, 220, -81, -81, [[23.58, 11.5], [23.53, 11.75], [23.57, 12.05], [23.5, 12.3]]], [220, 60, -81, -81, [[23.5, 12.3], [23.55, 12.5], [23.64, 12.6]]],
    [46, 60, -63.8, -7.5, [[28.26, 14], [28.4, 14.35], [28.9, 14.6], [29.7, 14.75], [30.8, 14.7], [32, 14.85], [33.2, 14.6], [34.6, 14.75], [35.9, 14.4], [36.7, 14.2]]]],
};
// the light that the water of a land throws back and the light it swallows per metre: as in land.js
const FAR = {
  hanlu: { back: [.011, .034, .035], eat: [.85, .46, .50] },
  carillon: { back: [.016, .022, .018], eat: [.50, .40, .60] },
  valdorne: { back: [.013, .046, .050], eat: [.45, .14, .13] },
  ravipura: { back: [.046, .050, .026], eat: [.60, .46, .70] },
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
const fbm = (x, z, f, s, n = 4) => { let o = 0, a = .5; for (let k = 0; k < n; k++, f *= 2, a /= 2) o += (noise1(x, z, f, s + k) - .5) * a; return o; };
// colours: sRGB bytes to light and back
const lin = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= .04045 ? i / 255 / 12.92 : ((i / 255 + .055) / 1.055) ** 2.4)),
  enc = v => (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055);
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

// how the game shows a land and the 9 km around it from far above (shoot-land.mjs): C colour (sRGB bytes), woods and share of rock, F share of farmland. Water has the colour it has from the air. How
// thick the woods stand comes from the land's own mask, by which the game plants its trees: their crowns in the photograph cover more than that
function shot(id) {
  const b = fs.readFileSync(`${RAW}/world/${id}.bin`), m = fs.readFileSync(`${RAW}/world/${id}_m.bin`), M = Float32Array.from({ length: nm * nm }, (_, k) => m[k * 4]), s = R * NM / SPAN;
  const n = sqrt(b.length / 8), q = n / WN, C = new Uint8Array(WN * WN * 5), F = new Uint8Array(WN * WN), v = new Float64Array(6);
  if (q % 1) throw new Error(`${id}.bin has ${n} points a side, not a multiple of ${WN}: run tools/shoot-land.mjs again`);
  for (let j = 0; j < WN; j++) for (let i = 0; i < WN; i++) {
    v.fill(0); for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) { const a = ((j * q + y) * n + i * q + x) * 8; for (let e = 0; e < 6; e++) v[e] += e < 3 ? (b[a + e] / 255) ** 2 : b[a + e]; }
    const k = j * WN + i; for (let e = 0; e < 5; e++) C[k * 5 + e] = e < 3 ? byte(v[e] / q / q) : round(v[e] / q / q); F[k] = round(v[5] / q / q);
    C[k * 5 + 3] = round(bi(M, nm, (i + .5 - OUT) * s + EXT - .5, (j + .5 - OUT) * s + EXT - .5) * (1 - F[k] / 255));
  }
  return { C, F };
}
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

// ---- the lie of a land with the country around it, WN x WN points, the square in the middle: H ground or bed, V level of the water or DRY. odd: land where the photograph shows water
// a reef under water that the survey takes for level ground (land coordinates); inside the square build-land.mjs has taken it away
const REEF = { hanlu: [[3700, 6600], [4530, 6600], [4500, 6760], [4400, 6930], [4340, 7180], [4330, 7400], [4330, 7700], [4390, 7900], [4250, 8200], [3700, 8200]] };
async function around(L) {
  const n = WN, m = SQ, o = OUT, G = GEO[L.id], G0 = PLACE[L.id].from, dir = `${RAW}/land/${L.id}_wide/`, at = (i, j) => (j + o) * n + i + o, cell = SIDE / NH, all = n * n;
  const f = fs.readFileSync(dir + 'h.f32'), D = new Float32Array(f.buffer.slice(f.byteOffset, f.byteOffset + f.length)), dn = sqrt(D.length), q = dn / n;
  const survey = (i, j) => bi(D, dn, (i + .5) * q - .5, (j + .5) * q - .5) - G.base, h = new Float32Array(all), w = new Float32Array(all).fill(DRY), odd = new Uint8Array(all);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = survey(i, j);
  const P = await sharp(dir + 'c.png').resize(n, n).removeAlpha().raw().toBuffer();
  // water outside: the sea by height and colour, lakes where the survey is perfectly level. blank: no photograph there
  let wet = new Uint8Array(all);
  const lev = new Float32Array(all).fill(SEA), blank = new Uint8Array(all), lake = L.id === 'valdorne' || L.id === 'carillon', sum = k => P[k * 3] + P[k * 3 + 1] + P[k * 3 + 2], e = round(48 / R);
  for (let k = 0; k < all; k++) if (sum(k) < 6) for (let b = -e; b <= e; b += e) for (let a = -e; a <= e; a += e) { const i = k + b * n + a; if (i >= 0 && i < all) blank[i] = 1; }
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const k = j * n + i, y = h[k] + G.base, r = P[k * 3], g = P[k * 3 + 1], b = P[k * 3 + 2];
    if (G.sea) wet[k] = y < .45 || y < 2.6 && b > r * 1.1 || y < 1.5 && blank[k] ||
      !lake && (y < 40 && (b > r * 1.35 && b > g * 1.12 || blank[k]) || y < 120 && b > r * 1.55 && g > r * 1.5 && g > 95) ? 1 : 0;
    // the survey has ground in places where the camera saw the sea, or a reef
    if (REEF[L.id] && inside(REEF[L.id], G0[0] + (i - o + .5) * R, G0[1] + (j - o + .5) * R)) wet[k] = 1;
    if (lake && (!G.sea || h[k] > 2) && sum(k) < (G.sea ? 230 : 190) && abs(h[k + 2] - h[k]) + abs(h[k - 2] - h[k]) + abs(h[k + 2 * n] - h[k]) + abs(h[k - 2 * n] - h[k]) < .05)
      { wet[k] = 1; lev[k] = h[k]; }
  }
  for (let r = 0; r < 4; r++) { // single points go, small gaps close
    const a = wet.slice();
    for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      const k = j * n + i, s = a[k - n - 1] + a[k - n] + a[k - n + 1] + a[k - 1] + a[k] + a[k + 1] + a[k + n - 1] + a[k + n] + a[k + n + 1]; wet[k] = s > 4 ? 1 : 0;
      if (lake && wet[k] && !a[k]) lev[k] = max(...[-1, 1, -n, n].map(e => a[k + e] ? lev[k + e] : DRY));
    }
  }
  { // no puddles, no specks of land
    const seen = new Uint8Array(all), q = new Int32Array(all);
    for (let k = 0; k < all; k++) if (!seen[k]) {
      const v = wet[k]; let m = 1; q[0] = k; seen[k] = 1;
      for (let a = 0; a < m; a++) {
        const c = q[a], i = c % n; for (const e of [i ? c - 1 : -1, i < n - 1 ? c + 1 : -1, c - n, c + n]) if (e >= 0 && e < all && !seen[e] && wet[e] === v) { seen[e] = 1; q[m++] = e; }
      }
      if (m * R * R < (v ? lake ? 1e4 : 1.2e5 : 1.3e4)) for (let a = 0; a < m; a++) {
        const c = q[a]; wet[c] = v ^ 1; if (lake && !v) lev[c] = lev[q[0] - 1] > -9e3 && wet[q[0] - 1] ? lev[q[0] - 1] : h[c];
      }
    }
  }
  for (let i = 0; i < n; i++) for (const r of [1, 0]) { wet[r * n + i] = wet[(r + 1) * n + i]; wet[(n - 1 - r) * n + i] = wet[(n - 2 - r) * n + i]; }
  for (let j = 0; j < n; j++) for (const r of [1, 0]) { wet[j * n + r] = wet[j * n + r + 1]; wet[j * n + n - 1 - r] = wet[j * n + n - 2 - r]; }
  // the bed gets deeper from the shore on; where the camera saw it shine lies one of Hanlu's reefs
  const deep = edt(k => !wet[k], n, n), bed = k => -max(.8, lerp(min(26, 1.2 + deep[k] * R * .06), .9 + min(1.4, deep[k] * R * .01), L.id === 'hanlu' ? clamp((sum(k) / 3 - 95) / 70) : 0));
  const y0 = new Float32Array(m * m), rim = ceil(40 / R), damp = (u, v) => w[at(clamp(u, rim, m - 1 - rim), clamp(v, rim, m - 1 - rim))] > -9e3;
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const u = (i + .5) * R, v = (j + .5) * R, y = bi(L.h, NH, u / cell - .5, v / cell - .5), l = L.w[min(NW - 1, v * NW / SIDE | 0) * NW + min(NW - 1, u * NW / SIDE | 0)];
    y0[j * m + i] = y; if (l > y) w[at(i, j)] = l;
  }
  const along = [t => [t, 0], t => [t, m - 1], t => [0, t], t => [m - 1, t]].map(f => { // how far along each edge of the square the next water is, in metres
    const d = new Float32Array(m).fill(1e5); let s = 1e5;
    for (let t = 0; t < m; t++) d[t] = s = damp(...f(t)) ? 0 : s + R;
    for (let t = m - 1; t >= 0; t--) d[t] = s = min(d[t], s + R);
    return d;
  });
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = j * n + i, a = i - o, b = j - o, u = clamp(a, 0, m - 1), v = clamp(b, 0, m - 1), d = hypot(a - u, b - v) * R, e = v * m + u; if (!d) { h[k] = y0[e]; continue; }
    const z = at(clamp(u, rim, m - 1 - rim), clamp(v, rim, m - 1 - rim)), sea = w[z] > -9e3;
    const next = min(b < 0 ? along[0][u] : b >= m ? along[1][u] : 1e5, a < 0 ? along[2][v] : a >= m ? along[3][v] : 1e5);
    const keep = min(1.2 * next, 120 + 1500 * clamp(fbm((i + u) * KM, (j + v) * KM, 1, 61) + .25)) * (1 + .8 * fbm(i * KM, j * KM, 4, 65, 3));
    if (wet[k] && !sea && d < keep) { h[k] = lev[k] + max(2.1, (y0[e] - lev[k]) * (1 - d / keep)); odd[k] = 1; continue; } // the land goes on for a bit
    if (wet[k]) { w[k] = lev[k]; h[k] = lev[k] + bed(k); }
    if (sea === (w[k] > -9e3)) h[k] += (y0[e] - (sea ? w[z] + bed(z) : survey(u + o, v + o))) * (1 - smooth(0, 700, d));
  }
  log(L.id, 'with the country around it');
  return { ...L, H: h, V: w, B: blunt(h, w), S: steep(h, w, n, n), odd };
}
// the mean of the 2 r + 1 points around every point of a square sheet, both ways
function mean(A, n, r) {
  const B = A.slice(), line = new Float64Array(n), pass = (o, s) => {
    let v = 0; for (let i = -r; i <= r; i++) v += B[o + clamp(i, 0, n - 1) * s];
    for (let i = 0; i < n; i++) { line[i] = v / (2 * r + 1); v += B[o + min(n - 1, i + r + 1) * s] - B[o + max(0, i - r) * s]; }
    for (let i = 0; i < n; i++) B[o + i * s] = line[i];
  };
  for (let i = 0; i < n; i++) pass(i * n, 1);
  for (let i = 0; i < n; i++) pass(i, n);
  return B;
}
// the lie of the land without its hills and gullies (everything smaller than about 600 m is gone), a point for every 4 x 4
function blunt(h, w) {
  const n = WN / 4, r = round(80 / R), A = new Float32Array(n * n); for (let k = 0; k < n * n; k++) { const q = ((k / n | 0) * 4 + 2) * WN + (k % n) * 4 + 2; A[k] = max(h[q], w[q]); }
  return mean(mean(A, n, r), n, r);
}
// how steep it is thereabouts (metres per metre), out of the means of squares of 125 m -> a function of the place in points. closed: the sheet is the whole world and goes on at its other side
function steep(h, w, nx, nz, closed) {
  const q = 125 / R, n = nx / q, m = nz / q, S = new Float32Array(n * m), e = round(32 / R), on = closed ? mod : (v, l) => clamp(v, 0, l - 1);
  const y = (i, j) => { const k = on(j, nz) * nx + on(i, nx); return max(h[k], w[k]); };
  for (let k = 0; k < n * m; k++) for (let t = 0; t < 16; t++) {
    const i = (k % n) * q + ((t & 3) + .5) * q / 4 | 0, j = (k / n | 0) * q + ((t >> 2) + .5) * q / 4 | 0; S[k] += hypot(y(i + e, j) - y(i - e, j), y(i, j + e) - y(i, j - e)) / (32 * e * R);
  }
  return (u, v) => {
    u = u / q - .5; v = v / q - .5; const i = floor(u), j = floor(v), a = on(i, n), b = on(i + 1, n), c = on(j, m) * n, d = on(j + 1, m) * n;
    return lerp(lerp(S[c + a], S[c + b], u - i), lerp(S[d + a], S[d + b], u - i), v - j);
  };
}
// ---- the land's own pictures (heights, water, photograph, mask) continued over the country around it, for shoot-land.mjs: the same points as in the game, and EXT points of the mask more on every
// side.
// The photograph out there belongs to the same survey as the land's own and goes through the same rules. ponytail: those of build-land.mjs, written down a second time; to be shared when one of them
// changes
const EXT = 660, EC = EXT * NC / NM, EH = EXT * NH / NM, nm = NM + 2 * EXT, nc = NC + 2 * EC, nh = NH + 2 * EH;
const vn = (x, y) => {
  const i = floor(x), j = floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  return lerp(lerp(hash2(i, j), hash2(i + 1, j), u), lerp(hash2(i, j + 1), hash2(i + 1, j + 1), u), v);
};
const fb = (x, y) => vn(x, y) * .5 + vn(x * 2.03 + 7, y * 2.03) * .25 + vn(x * 4.1, y * 4.1 + 3) * .14 + vn(x * 8.3 + 1, y * 8.3) * .11;
const grey = c => c[0] * .3 + c[1] * .59 + c[2] * .11, vivid = (c, s) => { const l = grey(c); for (let e = 0; e < 3; e++) c[e] = l + (c[e] - l) * s; };
// what grows at a point, and its colour in the season of the land. c: the colour in the photograph without its sun; l: how bright, gr: how green; y: height; up: how level; x, z: the place in the
// land's own metres; field: number of the field there, -1 for none -> c, trees in c[3], bare rock in c[4]
const RULES = {
  hanlu(c, l, gr, y, up) {
    c[3] = smooth(.20, .09, l) * smooth(.0, .07, gr) * smooth(.45, .62, up); c[4] = max(smooth(.62, .45, up), smooth(.25, .4, l) * .8);
    vivid(c, 1.12); c[0] *= 1.02; c[1] *= 1.02; c[2] *= .84;
  },
  carillon(c, l, gr, y, up, x, z) {
    const f = smooth(.43, .55, fb(x / 420 + 9, z / 420) + smooth(120, 20, y) * .10 - (1 - up) * .4) * smooth(.14, .07, l), bare = max(smooth(.80, .62, up), smooth(.12, .22, l) * smooth(60, 160, y));
    const p = smooth(.42, .62, fb(x / 150, z / 150 + 40)) * .7, g = smooth(.35, .6, fb(x / 260 + 70, z / 260)), v = .72 + .66 * fb(x / 38, z / 38), k = (1 - f) * (1 - bare) * .78; vivid(c, 1.25);
    c[0] = lerp(c[0], lerp(lerp(.120, .085, g), .098, p) * v, k); c[1] = lerp(c[1], lerp(lerp(.100, .098, g), .058, p) * v, k); c[2] = lerp(c[2], lerp(lerp(.046, .036, g), .056, p) * v, k);
    if (f > .05) { c[0] *= lerp(1, .80, f); c[1] *= lerp(1, 1.02, f); c[2] *= lerp(1, .62, f); }
    c[3] = f; c[4] = bare;
  },
  valdorne(c, l, gr, y, up, x, z) {
    const f = smooth(.075, .045, l) * smooth(-.02, .08, gr) * smooth(1050, 760, y), bare = max(smooth(.80, .62, up), smooth(.16, .28, l) * smooth(.10, .0, gr) * smooth(80, 260, y + (1 - up) * 900)),
      k = (1 - f) * (1 - bare) * smooth(900, 500, y) * .84;
    for (let e = 0; e < 3; e++) c[e] = lerp(c[e], [.085, .125, .032][e] * (.75 + .6 * l / .16) * (.86 + .3 * fb(x / 210 + e * .02, z / 210)), k);
    c[3] = f; c[4] = bare;
  },
  ravipura(c, l, gr, y, up, x, z, field) {
    const f = smooth(.085, .045, l) * smooth(-.04, .05, gr) * smooth(30, 60, y + max(0, -z - 1500) * .02), plain = smooth(15, 8, y) * smooth(.985, .995, up), r = field < 0 ? 1 : hash2(field, 77),
      v = .72 + .5 * fb(x / 60, z / 60);
    if (plain > 0 && r < .48) for (let e = 0; e < 3; e++) c[e] = lerp(c[e], (r < .2 ? [.46, .33, .022] : [.075, .15, .022])[e] * v, (r < .2 ? .86 : .7) * plain); else { c[0] *= 1.048; c[2] *= .856; }
    if (y > 30 && f < .3) { c[0] *= 1.06; c[1] *= .97; c[2] *= .80; }
    c[3] = f; c[4] = smooth(.80, .62, up);
  },
};
// the pictures themselves, written to <RAW>/world/<land>_{h,w,n,c,m}.bin; and one to look at, <land>_look.jpg
async function dress(L) {
  const { id, H, V, odd } = L, G = GEO[id], [x0, z0] = PLACE[id].from, ca = SPAN / NC, ch = SPAN / NH, dir = `${RAW}/land/${id}_wide/`,
    own = (i, j, n, e) => i >= e && j >= e && i < e + n && j < e + n;
  // heights and water: the land's own inside, those of around() outside, where a shore also knows the level of the water beside it. dep: how deep the water is, below zero where it is dry
  const h = new Float32Array(nh * nh), w = new Float32Array(nh * nh), dep = new Float32Array(nh * nh), W0 = new Float32Array(WN * WN), rim = round(20 / R);
  for (let j = 0; j < WN; j++) for (let i = 0; i < WN; i++) {
    let v = DRY; for (let b = -rim; b <= rim; b++) for (let a = -rim; a <= rim; a++) v = max(v, V[clamp(j + b, 0, WN - 1) * WN + clamp(i + a, 0, WN - 1)]); W0[j * WN + i] = v;
  }
  for (let j = 0; j < nh; j++) for (let i = 0; i < nh; i++) {
    const k = j * nh + i, u = (i - EH + .5) * ch, v = (j - EH + .5) * ch, q = clamp(floor(v / R) + OUT, 0, WN - 1) * WN + clamp(floor(u / R) + OUT, 0, WN - 1);
    if (own(i, j, NH, EH)) { h[k] = L.h[(j - EH) * NH + i - EH]; w[k] = L.w[min(NW - 1, v * NW / SPAN | 0) * NW + min(NW - 1, u * NW / SPAN | 0)]; dep[k] = w[k] - h[k]; }
    else { h[k] = bi(H, WN, u / R + OUT - .5, v / R + OUT - .5); w[k] = W0[q]; dep[k] = V[q] > -9e3 ? max(.1, V[q] - h[k]) : -1; }
  }
  // which way the ground faces, and whether it is a hollow or a ridge: as in Land.paint
  const N4 = new Uint8Array(nh * nh * 4), up = new Float32Array(nh * nh), nx = new Float32Array(nh * nh), nz = new Float32Array(nh * nh), M = mean(h, nh, 5);
  for (let j = 0; j < nh; j++) for (let i = 0; i < nh; i++) {
    const k = j * nh + i, x = (h[j * nh + min(nh - 1, i + 1)] - h[j * nh + max(0, i - 1)]) / (2 * ch), z = (h[min(nh - 1, j + 1) * nh + i] - h[max(0, j - 1) * nh + i]) / (2 * ch),
      l = hypot(x, z, 1), d = hash(i, j, 3) - .5;
    nx[k] = -x / l; nz[k] = -z / l; up[k] = 1 / l;
    N4.set([clamp((nx[k] * .5 + .5) * 255 + d + .5, 0, 255), clamp((nz[k] * .5 + .5) * 255 - d + .5, 0, 255), 255, clamp(.5 + (h[k] - M[k]) * .035) * 255], k * 4);
  }
  // the photograph, and where its sun stood when the land was photographed
  const p0 = await sharp(dir + 'c.png').removeAlpha().raw().toBuffer({ resolveWithObject: true }), pad = round(((nc * ca - 32000) / 2) / (32000 / p0.info.width));
  const p1 = await sharp(p0.data, { raw: p0.info }).extend({ top: pad, bottom: pad, left: pad, right: pad, extendWith: 'copy' }).raw().toBuffer({ resolveWithObject: true }),
    C = await sharp(p1.data, { raw: p1.info }).resize(nc, nc, { fit: 'fill' }).raw().toBuffer();
  const near = (i, j) => clamp(round((j + .5) * NH / NC - .5), 1, nh - 2) * nh + clamp(round((i + .5) * NH / NC - .5), 1, nh - 2), F = new Float32Array(nc * nc * 3), c = [0, 0, 0, 0, 0], s = [];
  for (let k = 0; k < F.length; k++) F[k] = lin[C[k]];
  const town = (i, j) => G.site.some(p => inside(p, x0 + (i - EC + .5) * ca, z0 + (j - EC + .5) * ca)), lum = k => F[k * 3] * .3 + F[k * 3 + 1] * .59 + F[k * 3 + 2] * .11;
  for (let j = EC + 8; j < EC + NC; j += 11) for (let i = EC + 8; i < EC + NC; i += 11) {
    const k = near(i, j); if (up[k] < .985 && dep[k] <= 0 && !town(i, j)) s.push([nx[k], up[k], nz[k], lum(j * nc + i)]);
  }
  let best = { r: 0 };
  for (let e = 20; e <= 75; e += 5) for (let a = 0; a < 360; a += 10) {
    const X = cos(a * .01745) * cos(e * .01745), Y = sin(e * .01745), Z = sin(a * .01745) * cos(e * .01745); let sx = 0, sy = 0, xx = 0, yy = 0, xy = 0;
    for (const [p, q, r, l] of s) { const x = max(0, p * X + q * Y + r * Z); sx += x; sy += l; xx += x * x; yy += l * l; xy += x * l; }
    const n = s.length, r = (n * xy - sx * sy) / sqrt((n * xx - sx * sx) * (n * yy - sy * sy)), B = (n * xy - sx * sy) / (n * xx - sx * sx);
    if (r > best.r) best = { r, a, e, X, Y, Z, B, A: (sy - B * sx) / n };
  }
  log('  sun in the photograph', best.a, best.e, 'fit', best.r.toFixed(2));
  // the sun is taken out. sure: how far the colour can be trusted: not in shadows, not where people live, not where there is no photograph. bins: mean colours by height and slope
  const sure = new Float32Array(nc * nc), amb = max(.012, best.A), flat = amb + best.B * best.Y, HB = 28, SB = 7, bins = new Float64Array(HB * SB * 4),
    bin = k => clamp((h[k] + 10) / 90 | 0, 0, HB - 1) * SB + min(SB - 1, (1 - up[k]) * 14 | 0);
  for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) {
    const k = near(i, j), a = j * nc + i, o = a * 3, l = lum(a), f = best.r > .2 ? clamp(flat / max(amb * .8, amb + best.B * max(0, nx[k] * best.X + up[k] * best.Y + nz[k] * best.Z)), .55, 2.6) : 1,
      r = F[o] *= f, g = F[o + 1] *= f, b = F[o + 2] *= f;
    if (dep[k] > 0 || C[o] + C[o + 1] + C[o + 2] < 6) continue;
    sure[a] = id === 'valdorne' ? b > r * 1.15 && l < .045 ? 0 : smooth(.012, .03, l)
      : id === 'hanlu' && (g < r * 1.12 + .004 || b > g * .92) || id === 'carillon' && min(r, g, b) > .16 && up[k] > .97 ? 0 : 1;
    if (sure[a] > .9) { const q = bin(k) * 4; bins[q] += r; bins[q + 1] += g; bins[q + 2] += b; bins[q + 3]++; }
  }
  const all = [0, 1, 2, 3].map(e => { let v = 0; for (let q = e; q < bins.length; q += 4) v += bins[q]; return v; });
  for (let y = 0; y < HB; y++) for (let x = 0; x < SB; x++) {
    const q = (y * SB + x) * 4; if (bins[q + 3] >= 60) continue; let v = [0, 0, 0, 0];
    for (let e = -3; e <= 3; e++) for (let g = -1; g <= 1; g++) { const t = (clamp(y + e, 0, HB - 1) * SB + clamp(x + g, 0, SB - 1)) * 4; if (bins[t + 3] >= 60) v = v.map((a, k) => a + bins[t + k]); }
    if (!v[3]) v = all; v.forEach((a, k) => { bins[q + k] = a; });
  }
  // what cannot be trusted takes the colour of what lies around it: from coarse to fine
  const lv = []; { let n = nc, A = null; while (n > 8) {
    const m = n >> 1, B = new Float32Array(m * m * 4), get = A ? (a, e) => A[a * 4 + e] : (a, e) => e < 3 ? F[a * 3 + e] * sure[a] : sure[a];
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const a = j * 2 * n + i * 2; for (let e = 0; e < 4; e++) B[(j * m + i) * 4 + e] = (get(a, e) + get(a + 1, e) + get(a + n, e) + get(a + n + 1, e)) / 4;
    }
    lv.push([m, B]); n = m; A = B;
  } }
  let U = null, un = 0;
  const blur = (i, j, e) => {
    const x = clamp((i - .5) / 2, 0, un - 1.001), y = clamp((j - .5) / 2, 0, un - 1.001), p = x | 0, q = y | 0, f = x - p, k = (q * un + p) * 3 + e;
    return lerp(lerp(U[k], U[k + 3], f), lerp(U[k + un * 3], U[k + un * 3 + 3], f), y - q);
  };
  for (const [m, B] of lv.reverse()) {
    const O = new Float32Array(m * m * 3);
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
      const k = j * m + i, a = B[k * 4 + 3], t = U ? clamp(a * 1.6) : 1; for (let e = 0; e < 3; e++) { const v = U ? blur(i, j, e) : 0; O[k * 3 + e] = a > 1e-4 ? lerp(v, B[k * 4 + e] / a, t) : v; }
    }
    U = O; un = m;
  }
  for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) {
    const a = j * nc + i, t = sure[a]; if (t >= .999) continue; const q = bin(near(i, j)) * 4, g = .8 + .4 * fb((i - EC) / 5, (j - EC) / 5);
    for (let e = 0; e < 3; e++) { const v = F[a * 3 + e]; F[a * 3 + e] = lerp(lerp(lerp(blur(i, j, e), v, t), bins[q + e] / max(1, bins[q + 3]), .45) * g, v, t); }
  }
  // Ravipura's plain: fields as the camera saw them, each with a number
  const fn = nc >> 1, field = new Int32Array(fn * fn).fill(-1); if (id === 'ravipura') {
    const Q = new Float32Array(fn * fn * 3), v = new Float64Array(9), size = [];
    for (let j = 0; j < fn; j++) for (let i = 0; i < fn; i++) for (let e = 0; e < 3; e++) {
      for (let t = 0; t < 9; t++) v[t] = sqrt(F[(clamp(j * 2 + (t / 3 | 0) - 1, 0, nc - 1) * nc + clamp(i * 2 + t % 3 - 1, 0, nc - 1)) * 3 + e]); v.sort(); Q[(j * fn + i) * 3 + e] = v[4];
    }
    for (let k = 0; k < fn * fn; k++) if (field[k] < 0) {
      const n = size.length, q = [k]; field[k] = n;
      for (let a = 0; a < q.length; a++) { const c = q[a], i = c % fn; for (const e of [i ? c - 1 : -1, i < fn - 1 ? c + 1 : -1, c - fn, c + fn]) if (e >= 0 && e < fn * fn && field[e] < 0) {
        let d = 0, b = 0; for (let g = 0; g < 3; g++) { d = max(d, abs(Q[e * 3 + g] - Q[c * 3 + g])); b = max(b, abs(Q[e * 3 + g] - Q[k * 3 + g])); }
        if (d < .022 && b < .075) { field[e] = n; q.push(e); }
      } }
      size.push(q.length);
    }
    for (let k = 0; k < fn * fn; k++) if (size[field[k]] <= 90) field[k] = -1;
  }
  // the rules; inside, the land's own files
  const O = Buffer.alloc(nc * nc * 4, 255), T = new Uint8Array(nc * nc * 2), M4 = new Uint8Array(nm * nm * 4).fill(255),
    pic = (s, n) => sharp(`assets/land_${id}_${s}.webp`).resize(n, n).removeAlpha().raw().toBuffer(), c1 = await pic('c', NC), m1 = await pic('m', NM),
    sand = id === 'hanlu' ? [.42, .40, .30] : [.16, .15, .11];
  const fold = (v, n) => clamp(v < 0 ? -1 - v : v >= n ? 2 * n - 1 - v : v, 0, n - 1);
  for (let j = 0; j < nc; j++) for (let i = 0; i < nc; i++) {
    const a = j * nc + i, k = near(i, j), x = x0 + (i - EC + .5) * ca, z = z0 + (j - EC + .5) * ca;
    // land where the camera saw water is like that on the other side of the border
    if (own(i, j, NC, EC) || odd[clamp(floor((z - z0) / R) + OUT, 0, WN - 1) * WN + clamp(floor((x - x0) / R) + OUT, 0, WN - 1)]) {
      const p = fold(i - EC, NC), q = fold(j - EC, NC), t = ((q >> 1) * NM + (p >> 1)) * 3; for (let e = 0; e < 3; e++) O[a * 4 + e] = c1[(q * NC + p) * 3 + e]; T[a * 2] = m1[t];
      T[a * 2 + 1] = m1[t + 1]; continue;
    }
    for (let e = 0; e < 3; e++) c[e] = F[a * 3 + e]; c[3] = c[4] = 0;
    if (dep[k] > 0) for (let e = 0; e < 3; e++) c[e] = lerp(sand[e], [.02, .05, .06][e], clamp(dep[k] / 6));
    else { const l = grey(c); RULES[id](c, l, (c[1] - max(c[0], c[2] * .9)) / (l + .01), h[k], up[k], x, z, field[(j >> 1) * fn + (i >> 1)]); }
    for (let e = 0; e < 3; e++) O[a * 4 + e] = byte(clamp(c[e], .004, .9)); T[a * 2] = 255 * clamp(c[3]); T[a * 2 + 1] = 255 * clamp(c[4]);
  }
  match(O, T, ca, (i, j) => dep[near(i, j)] <= 0);
  for (let j = 0; j < nm; j++) for (let i = 0; i < nm; i++) for (let e = 0; e < 2; e++) {
    const a = (j * 2 * nc + i * 2) * 2 + e; M4[(j * nm + i) * 4 + e] = (T[a] + T[a + 2] + T[a + nc * 2] + T[a + nc * 2 + 2]) / 4;
  }
  farms(id, h, w, O, M4);
  fs.mkdirSync(`${RAW}/world`, { recursive: true });
  for (const [n, A] of [['h', h], ['w', w], ['n', N4], ['c', O], ['m', M4]]) fs.writeFileSync(`${RAW}/world/${id}_${n}.bin`, Buffer.from(A.buffer, A.byteOffset, A.byteLength));
  const m3 = Buffer.alloc(nm * nm * 3); for (let k = 0; k < nm * nm; k++) { m3[k * 3] = M4[k * 4 + 3]; m3[k * 3 + 1] = M4[k * 4]; m3[k * 3 + 2] = M4[k * 4 + 1]; }
  const half = b => b.resize(1172, 1172).jpeg({ quality: 90 }).toBuffer(); await sharp({ create: { width: 2344, height: 1172, channels: 3, background: '#000' } }).composite([
    { input: await half(sharp(O, { raw: { width: nc, height: nc, channels: 4 } }).removeAlpha()), left: 0, top: 0 },
      { input: await half(sharp(m3, { raw: { width: nm, height: nm, channels: 3 } })), left: 1172, top: 0 }]).jpeg({ quality: 88 }).toFile(`${RAW}/world/${id}_look.jpg`);
  log(id, 'dressed');
}
// The country outside begins with the colours, the woods and the rock that the land has on its own side of the border (means of 250 m each way, of 600 m along it), and goes over into its own within
// 1.5 km: the land's files were made from another cut of the survey, and one would see where they end
function match(O, T, ca, dry) {
  const D = round(250 / ca), n = NC / 8, w = round(300 / ca / 8), K = [0, 1, 2, 3].map(() => new Float32Array(n * 5));
  // north, east, south, west. u: along the side, d: outwards, below zero inside
  [(u, d) => [EC + u, EC - 1 - d], (u, d) => [EC + NC + d, EC + u], (u, d) => [EC + u, EC + NC + d], (u, d) => [EC - 1 - d, EC + u]].forEach((at, s) => {
    const A = new Float64Array(n * 12);
    for (let u = 0; u < NC; u += 2) for (let d = -D; d < D; d += 2) {
      const [i, j] = at(u, d), a = j * nc + i, o = (u >> 3) * 12 + (d < 0 ? 0 : 6); if (!dry(i, j)) continue;
      for (let e = 0; e < 5; e++) A[o + e] += e < 3 ? lin[O[a * 4 + e]] : T[a * 2 + e - 3]; A[o + 5]++;
    }
    for (let q = 0; q < n; q++) {
      const v = new Float64Array(12); for (let b = -w; b <= w; b++) for (let e = 0; e < 12; e++) v[e] += A[clamp(q + b, 0, n - 1) * 12 + e];
      const a = v[5], b = v[11]; if (min(a, b) < D * w) { K[s].fill(1, q * 5, q * 5 + 5); continue; } // hardly anything but water
      for (let e = 0; e < 5; e++) K[s][q * 5 + e] = e < 3 ? clamp(v[e] / a / (v[6 + e] / b), .6, 1.7) : clamp((v[e] / a + 6) / (v[6 + e] / b + 6), .3, 3);
    }
  });
  const of = (s, t, e) => { const q = clamp(t / 8 - .5, 0, n - 1.001), i = q | 0; return lerp(K[s][i * 5 + e], K[s][i * 5 + 5 + e], q - i); }, r = ceil(1500 / ca);
  for (let j = EC - r; j < EC + NC + r; j++) for (let i = EC - r; i < EC + NC + r; i++) {
    const x = max(0, EC - i, i - EC - NC + 1), z = max(0, EC - j, j - EC - NC + 1), f = smooth(1500, 0, hypot(x, z) * ca); if (!(x + z) || !f || !dry(i, j)) continue;
    const a = j * nc + i, k = e => lerp(1, lerp(of(i < EC ? 3 : 1, clamp(j - EC, 0, NC - 1), e), of(j < EC ? 0 : 2, clamp(i - EC, 0, NC - 1), e), z / (x + z)), f);
    for (let e = 0; e < 3; e++) O[a * 4 + e] = byte(min(.9, lin[O[a * 4 + e]] * k(e))); for (let e = 0; e < 2; e++) T[a * 2 + e] = min(255, T[a * 2 + e] * k(3 + e));
  }
}
// where the country around is farmed: by the rule of the game (farm() in earth.js, which asks for a square of 14 km: here for the eight around, one after the other), into the fourth number of the
// mask
function farms(id, h, w, photo, M4) {
  const [x0, z0] = PLACE[id].from, ch = SPAN / NH, s = NM / 4, K = (x, z) => clamp(round((z - z0) / ch - .5) + EH, 0, nh - 1) * nh + clamp(round((x - x0) / ch - .5) + EH, 0, nh - 1),
    at = (x, z) => h[K(x, z)], level = (x, z) => max(-999, w[K(x, z)]);
  for (let k = 3; k < M4.length; k += 4) M4[k] = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (a || b) {
    const M = new Uint8Array(NM * NM * 4).fill(255), P = new Uint8Array(s * s * 4), i0 = EXT + a * NM, j0 = EXT + b * NM, on = (i, j) => i >= 0 && j >= 0 && i < nm && j < nm;
    for (let j = 0; j < NM; j++) for (let i = 0; i < NM; i++) if (on(i0 + i, j0 + j)) for (let e = 0; e < 2; e++) M[(j * NM + i) * 4 + e] = M4[((j0 + j) * nm + i0 + i) * 4 + e];
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (on(i0 + i * 4, j0 + j * 4)) for (let e = 0; e < 3; e++) {
      let v = 0; for (let t = 0; t < 64; t++) v += photo[(((j0 + j * 4) * 2 + (t >> 3)) * nc + (i0 + i * 4) * 2 + (t & 7)) * 4 + e]; P[(j * s + i) * 4 + e] = v / 64;
    }
    farm({ M, x0: x0 + a * SPAN, z0: z0 + b * SPAN, at, level }, LAYOUT[id], P);
    for (let j = 0; j < NM; j++) for (let i = 0; i < NM; i++) if (on(i0 + i, j0 + j)) M4[((j0 + j) * nm + i0 + i) * 4 + 3] = M[(j * NM + i) * 4 + 3];
  }
}

// a picture of polygons as numbers 0..1, drawn round the edges of the world too; pad: points added on every side
async function raster(polys, pad) {
  const w = NX + pad * 2, h = NZ + pad * 2, s = 1000 / R, d = [];
  for (const p of polys) for (const a of [-48, 0, 48]) for (const b of [-32, 0, 32])
    d.push('M' + p.map(([x, z]) => `${((x + a) * s + pad).toFixed(1)} ${((z + b) * s + pad).toFixed(1)}`).join('L') + 'Z');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%"/><g fill="#fff">${d.map(q => `<path d="${q}"/>`).join('')}</g></svg>`;
  // each on its own: two that run opposite ways would cut holes into one another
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
  const o = new Float32Array(N * 3), rag = new Float32Array(N), reach = ceil(1400 / R), S = 1000 / R;
  for (let k = 0; k < N; k++) { o[k * 3] = 1e9; rag[k] = 2.6 * fbm((k % NX + .5) * KM, ((k / NX | 0) + .5) * KM, 3, 97, 3); }
  for (const [w0, w1, y0, y1, p] of COAST.rivers) {
    const at = [];
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1], [c, d] = p[i], n = ceil(hypot(c - a, d - b) * 32); for (let t = 0; t < n; t++) at.push([lerp(a, c, t / n) * S, lerp(b, d, t / n) * S]);
    }
    for (let r = 0; r < 60; r++) for (let i = 1; i < at.length - 1; i++) for (const e of [0, 1]) at[i][e] = at[i][e] * .5 + (at[i - 1][e] + at[i + 1][e]) * .25; // rounder bends
    at.forEach(([x, z], i) => {
      const t = i / at.length, hw = max(26, lerp(w0, w1, t) / 2 * (1 + .5 * fbm(x / S, z / S, 4, 95))), y = lerp(y0, y1, t),
        [ex, ez] = (at[i + 1] ?? at[i]).map((v, e) => v - at[i][e]), l = ex * ex + ez * ez || 1;
      for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
        // however ragged its banks are, a river stays open: 40 m of it are always water
        const q = floor(x) + a, r = floor(z) + b, k = (mod(r, NZ) * NX + mod(q, NX)) * 3, px = q + .5 - x, pz = r + .5 - z, u = clamp((px * ex + pz * ez) / l),
          d = max(0, hypot(px - ex * u, pz - ez * u) * R + min(rag[k / 3] * hw, hw - 20));
        if (d - hw < o[k] - o[k + 1]) { o[k] = d; o[k + 1] = hw; o[k + 2] = y; }
      }
    });
  }
  return o;
}

// ---- the whole world on one grid: h ground or bed, w level of the water or DRY, C colour, woods and rock as in around(), town: a house stands there, who: 1 a land's own square, 5 New Meridian's
// ground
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
    y = q.at(x, z);
    const k = (clamp(round((z - q.z0) / q.c), 0, q.nz - 1) * q.nx + clamp(round((x - q.x0) / q.c), 0, q.nx - 1)) * 2, g = q.W[k], way = q.W[k + 1], n = .8 + .4 * noise1(x / 1000, z / 1000, 40, 7);
    for (let t = 0; t < 3; t++) c[t] = lerp(g > 0 ? lerp([.330, .285, .205][t], [.058, .080, .028][t] * n, g) : lerp([.330, .285, .205][t], ROCK[q.rock ?? 0][t] * n, -g), [.24, .22, .19][t],
      way * .8);
    c[3] = max(0, g) * .25; c[4] = max(0, -g);
  }
  return y;
}
// between two lands of very different height the ground would be a wall. It slides down until no slope of 125 m is steeper than 40 degrees; the squares themselves and all water stay as they are
function soften(h, w, far) {
  const q = 125 / R, n = NX / q, m = NZ / q, A = new Float32Array(n * m), fix = new Uint8Array(n * m), top = 105;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, c = (j / q | 0) * n + (i / q | 0); A[c] += h[k] / q / q; if (w[k] > -9e3 || !far(i, j)) fix[c] = 1; }
  const B = A.slice();
  for (let t = 0; t < 900; t++) { const O = A.slice(); for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const k = j * n + i; if (fix[k]) continue; let v = 0;
    for (const c of [j * n + (i + 1) % n, j * n + (i + n - 1) % n, (j + 1) % m * n + i, (j + m - 1) % m * n + i]) { const e = O[c] - O[k]; v += e > top ? e - top : e < -top ? e + top : 0; }
    A[k] = O[k] + v * .2; } }
  for (let k = 0; k < n * m; k++) A[k] -= B[k];
  const D = mean3(A, n, m); let most = 0; for (const v of D) most = max(most, abs(v)); log('  ground between the lands moved by up to', round(most), 'm');
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i, d = far(i, j); if (!d || w[k] > -9e3) continue; const u = mod((i + .5) / q - .5, n),
    v = mod((j + .5) / q - .5, m), a = u | 0, b = v | 0, f = u - a, g = v - b, a1 = (a + 1) % n, b1 = (b + 1) % m;
    h[k] = max(h[k] + lerp(lerp(D[b * n + a], D[b * n + a1], f), lerp(D[b1 * n + a], D[b1 * n + a1], f), g) * smooth(0, 250, d), min(h[k], .4)); }
}
// the mean of 3 x 3 on a sheet that closes at its edges
const mean3 = (A, n, m) => {
  const o = new Float32Array(n * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
    let v = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) v += A[mod(j + b, m) * n + mod(i + a, n)] * (a ? 1 : 2) * (b ? 1 : 2) / 16; o[j * n + i] = v;
  }
  return o;
};
// what grows where no land can say it: meadows, woods in the hollows, rock on the ridges and where it is steep, snow high up. The ground itself decides, so that it follows every gully
const WILD = { meadow: [.074, .104, .034, .05, 0], woods: [.030, .045, .018, .9, 0], scree: [.205, .190, .152, 0, .8], rock: [.142, .131, .106, 0, 1], snow: [.62, .65, .70, 0, .6] };
function wild(h, i, j, s) {
  const X = (i + .5) * KM, Z = (j + .5) * KM, e = round(32 / R), g = 3 * e, y = (a, b) => h[mod(j + b, NZ) * NX + mod(i + a, NX)], y0 = y(0, 0),
    f = lerp(hypot(y(e, 0) - y(-e, 0), y(0, e) - y(0, -e)) / (2 * e * R), s, .35);
  const low = (y(g, 0) + y(-g, 0) + y(0, g) + y(0, -g)) / 4 - y0, n1 = fbm(X, Z, 5, 327, 4), n2 = fbm(X, Z, 23, 331, 3), n3 = fbm(X, Z, 60, 335, 2); // low: above zero in a hollow
  const one = hash(i, j, 343) + hash(i >> 1, j >> 1, 344) - 1; // no edge is a line: single trees stand before the woods, single boulders in the grass
  const line = 760 + 420 * n1, t1 = smooth(-.04, .04, .04 + 1.2 * n1 + .7 * n2 + .5 * n3 + .13 * one + low * .012 + (400 - y0) * 3e-4) * smooth(line + 60, line - 60, y0 + 400 * n3 + 90 * one),
    t2 = smooth(.84, 1.10, f + .9 * n1 + n2 + n3 + .24 * one - low * .014 + smooth(500, 1200, y0) * .24) * clamp(.86 + 2.2 * n3 + .3 * one),
    t3 = smooth(850, 1250, y0 + 500 * n1 + low * 5) * smooth(1.25, .8, f + .5 * n2);
  const r = WILD.rock.map((v, t) => lerp(v, WILD.scree[t], smooth(-6, 14, low + 30 * n3))), c = WILD.meadow.map((v, t) => lerp(lerp(lerp(v, WILD.woods[t], t1), r[t], t2), WILD.snow[t], t3)),
    l = .86 + .28 * noise1(X, Z, 47, 325) + n1 * .3 + one * lerp(.10, .22, max(t1, t2)) + n2 * .5 * t2;
  return c.map((v, t) => t < 3 ? v * l : v);
}
async function build() {
  const land = []; for (const id of LANDS) land.push({ ...await around(await readLand(id)), ...shot(id) }); // one after the other: each needs a lot of memory
  const e1 = await shore(COAST.main), e2 = await shore(COAST.moors), rv = streams(); log('coasts and rivers');
  const h = new Float32Array(N), w = new Float32Array(N).fill(DRY), C = new Uint8Array(N * 5), T = new Uint8Array(N), town = new Uint8Array(N), who = new Uint8Array(N), half = SQ / 2, wide = WN / 2,
    c = new Float64Array(5), cw = new Float64Array(5), back = [0, 0, 0], eat = [0, 0, 0], at = [0, 0, 0, 0], G = [0, 0, 0, 0], D = [0, 0, 0, 0], way = [0, 0, 0, 0];
  const mid = LANDS.map(id => PLACE[id].at.map(v => v / R + half)), M5 = PLACE.meridian, rav = land[3],
    sheet = (L, x, z) => (floor((z - PLACE[L.id].at[1]) / R) + OUT) * WN + floor((x - PLACE[L.id].at[0]) / R) + OUT;
  const far = (i, j) => { let d = 1e9; for (const [a, b] of mid) d = min(d, hypot(max(0, abs(near(i + .5 - a, NX)) - half), max(0, abs(near(j + .5 - b, NZ)) - half))); return d * R; };
  let lie = null; // first round: the heights; second round: the colours, for which one must know how steep it became
  for (let turn = 0; turn < 2; turn++) { if (turn) { soften(h, w, far); lie = steep(h, w, NX, NZ, true); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i, X = (i + .5) * KM, Z = (j + .5) * KM, m5 = hypot(max(0, abs(near(X - 7, 48)) - 7), max(0, abs(near(Z - 23, 32)) - 7)) * 1000 - 350; // New Meridian lies in the open sea
    let e = min(max(e1[k], e2[k]), m5); const cont = smooth(-300, 500, e1[k]), moor = smooth(-700, 200, e2[k]); let sw = 0, sc = 0, ss = 0, bh = 0, bt = 0, bb = 0, dm = 1e9, top = 0, tw = DRY, th = 0;
    // bh ground or bed, bt what is to be seen, bb the lie of the land
    for (let n = 0; n < 4; n++) way[n] = fbm(X, Z, 1, 230 + n * 10, 3) * 9;
    let sb = 1e-11, dry = 1, fw = 0, sea = 0, by = 0; c.fill(0); cw.fill(0); for (let t = 0; t < 3; t++) { back[t] = [.013, .029, .031][t] * sb; eat[t] = .5 * sb; }
    for (let n = 0; n < 4; n++) {
      let a = near(i - mid[n][0], NX), b = near(j - mid[n][1], NZ);
      const F = FAR[LANDS[n]], d = hypot(max(0, abs(a + .5) - half), max(0, abs(b + .5) - half)) * R; // from the square
      // the Vahini's mud stays in front of its mouth: it does not reach the ocean, and there is none along the coasts beside it
      const gb = (n < 3 || !d ? 1 : smooth(1500, 200, d + 900 * fbm(X, Z, 1, 381, 4)) * (X > 46 || Z > 30 ? smooth(600, 50, rv[k * 3] - rv[k * 3 + 1]) : 1)) / (d + 200) ** 3;
      sb += gb; for (let t = 0; t < 3; t++) { back[t] += F.back[t] * gb; eat[t] += F.eat[t] * gb; }
      if (!n && a < 2 - wide) a = max(3 - wide, -WN - 1 - a); // Carillon's islands go on mirrored, far out in the ocean
      if (abs(a + .5) > wide - 1 || abs(b + .5) > wide - 1) continue;
      const q = (b + wide) * WN + a + wide, L = land[n],
        g = d ? 1 / (d + 30) ** 2.5 * exp(way[n] * smooth(0, 900, d) * smooth(2600, 1700, d)) * (n ? cont * (1 - smooth(7000, 8900, d)) : moor) + 1e-14 * (3000 / (d + 30)) ** 4 : 1e9;
      at[n] = q; G[n] = g; D[n] = d; if (L.V[q] > -9e3) dry = 0;
      sw += g; bh += L.H[q] * g; bt += max(L.H[q], L.V[q]) * g; if (d) bb += bi(L.B, WN / 4, (a + wide) / 4, (b + wide) / 4) * g; if (abs(L.V[q] - SEA) < .5) ss += g; if (d < dm) { dm = d; by = n; }
      if (g > top) { top = g; tw = L.V[q]; th = L.H[q]; }
    }
    // the first stretch beyond a square, now more of it, now less, looks like that land, whatever its ground has become there: nothing new begins where the square ends
    const late = lie && dm > 0 && land[by].V[at[by]] < -9e3 ? smooth(40, 200, dm - 420 * clamp(.5 + 1.6 * fbm(X, Z, 2, 341, 3))) : 1;
    const s = lie?.(i, j); let fit = 0, val = 0; for (let n = 0; n < 4; n++) if (G[n]) { // colours: one land or the other, and no straight line where they meet. c: of dry ground, cw: of water
      const d = D[n], f = dry && d < 2600 ? smooth(0, 500, d) * smooth(2600, 1700, d) * late : 0, q = at[n] * 5, S = land[n].C, own = lie && d ? land[n].S(at[n] % WN, at[n] / WN | 0) : 0;
      const up = lie && d ? lerp(1, exp(-16 * max(0, s - own - .03) - 3 * max(0, own - s - .12) - smooth(0, 1500, abs(h[k] - land[n].H[at[n]])) * 3), d === dm ? late : 1) : 1;
      // a land colours only what is about as steep and as high as it is itself: no fields on a mountainside
      const g = ((f ? G[n] * exp((fbm(X, Z, 1, 200 + n * 10) * 22 + fbm(X, Z, 11, 206 + n * 10, 3) * 10) * f) : G[n]) * up) ** 2;
      if (d) fit = max(fit, up * min(1, G[n] / top) ** .15); G[n] = 0; if (land[n].V[at[n]] > -9e3) { sea += g; for (let t = 0; t < 3; t++) cw[t] += lin[S[q + t]] * g; continue; }
      sc += g; for (let t = 0; t < 5; t++) c[t] += S[q + t] * g; fw += land[n].F[at[n]] * g; if (n === 1) val = g;
    }
    if (sw) { bh /= sw; bt /= sw; bb /= sw; } if (sea) for (let t = 0; t < 3; t++) cw[t] /= sea;
    if (sc > 1e-30) { for (let t = 0; t < 5; t++) c[t] = t < 3 ? lin[round(c[t] / sc)] : c[t] / sc / 255; T[k] = fw / sc; } else [.085, .100, .036, .15, 0].forEach((v, t) => { c[t] = v; });
    for (let t = 0; t < 3; t++) { back[t] /= sb; eat[t] /= sb; }
    let y = bh, lv = tw > -9e3 && (abs(tw - SEA) > .5 || bh < SEA) ? tw : DRY, old = lv; // old: there the colour is that of water already
    if (dm > 0) {
      if (lv < -9e3 && bh < SEA && ss > sw * .5) old = lv = SEA; // where one sea fades into another
      const d = rv[k * 3], hw = rv[k * 3 + 1], b = rv[k * 3 + 2], low = d < 1400 && b < SEA - 1; // low: beside a lake that lies deeper than the sea, which therefore ends at its coast
      if (low) e = min(e, D[0] - 320, D[0] - 640 + 1300 * fbm(X, Z, 1, 391, 5)); // Carillon's sea goes on for a while beyond its square
      if (low && e > 0 && abs(lv - SEA) < .5) { lv = old = DRY; fit = 0; }
      // mountains come down to the coast: the lie of the land does, their ridges and gullies stay and run out into the sea
      if (bh > 5 && m5 > 0) e = max(e, 380 - dm * .8);
      const f = e > 0 ? max(smooth(0, 2600, e), e * e / (e * e + dm * dm)) : 0;
      if (lv < -9e3 || abs(lv - SEA) > .5) {
        y = bb * f + (bh - bb) * lerp(.45, 1, f) + (e < 0 ? e * .25 : 0);
        // no lake hangs on a slope; the one between Carillon and Valdorne would lie half on it
        if (lv > -9e3 && (th - y > 3 || X > 23.2 && X < 23.95 && Z > 5.3 && Z < 6.4)) { lv = old = DRY; y = bb * f + (bt - bb) * lerp(.45, 1, f); fit = 0; }
      }
      if (lv < -9e3 && e > 0) y = lerp(y, max(y, .4 + 2.4 * smooth(0, 300, e)), (1 - smooth(900, 1800, e)) * smooth(0, 900, dm));
      if (lie) { // Valdorne's snow and rock stay up there; what no land has the right colour for grows as the ground says
        const l = luma(c[0], c[1], c[2]), o = mid[1], d1 = hypot(max(0, abs(near(i + .5 - o[0], NX)) - half), max(0, abs(near(j + .5 - o[1], NZ)) - half)) * R;
        const v = max(smooth(.3, .06, fit) * (X > 46 && X < 47.6 ? 1 - smooth(14.6, 15.6, Z) * smooth(31, 29.6, Z) : 1),
          (sc > 1e-30 ? val / sc : 0) * smooth(.55, .25, (c[1] - c[2]) / l) * smooth(.07, .14, l) * smooth(1000, 650, h[k] + 300 * fbm(X, Z, 3, 321, 4)) * smooth(200, 900, d1));
        // it ends in an edge, ragged like that of real woods, and does not fade over the fields
        const t = v * late, u = smooth(.38, .62, t + 6 * t * (1 - t) * fbm(X, Z, 19, 351, 3));
        if (u > .004) { wild(h, i, j, s).forEach((q, t) => { c[t] = lerp(c[t], q, u); }); T[k] *= 1 - u; }
      }
      if (X > 46 && X < 47.6 && Z > 14.6 && Z < 31 && e > -20) { // hills along Ravipura's coast: two pieces of its Buttes, one after the other, as large as they are
        const a = X - 46 - .62 * clamp(.5 + 1.9 * fbm(X, Z, 1, 311, 3)), b = Z - 15, q = sheet(rav, (36.9 + min(b, 8.6)) * 1000, (17.3 + a) * 1000),
          r = sheet(rav, (43.6 - max(0, b - 7)) * 1000, (21.2 + a) * 1000), v = smooth(7.2, 8.4, b), f = smooth(0, .4, a) * smooth(-20, 380, e) * smooth(14.6, 15.6, Z) * smooth(31, 29.6, Z);
        y += max(0, lerp(rav.H[q], rav.H[r], v)) * .75 * f; if (f > .02) old = lv = DRY;
        const s = smooth(0, .45, a), o = v > .5 ? r : q; for (let t = 0; t < 5; t++) c[t] = lerp(c[t], t < 3 ? lin[rav.C[o * 5 + t]] : rav.C[o * 5 + t] / 255, s);
      }
      if (e < 0 && (lv > -9e3 || y < 4 || e < -260)) {
        y = lerp(y, min(y, -3 - smooth(0, 900, -e) * 26), smooth(0, 60, dm)); lv = SEA;
      } else if (lv < -9e3 && y < SEA && bh > SEA && e < 1500 && !low) lv = SEA;
      if (d < 1400 && (lv < -9e3 || lv > b + 1 && abs(lv - SEA) > .5)) { // a valley as deep as the river needs it, and its banks. If it lies deeper than the sea, a dry rim keeps that out
        const own = y, rim = low ? 2.8 - max(0, e - 120) * .3 : DRY, l = max(rim, b + .8 + max(0, d - hw) * lerp(.10, .42, smooth(0, 500, d - hw)) * (1 + 1.5 * fbm(X, Z, 2, 271)));
        if (y > l) y = lerp(l, y, smooth(60, 1300, d - hw));
        if (d > hw || rim > b) y = lerp(own, max(rim, lerp(max(y, b + .8), y, smooth(hw + 60, hw + 400, d))), smooth(0, 300, dm)); else { lv = b; y = b - .5 - 5 * (1 - (d / hw) ** 2); }
      }
      const y5 = X < 14 && Z > 16 && Z < 30 ? meridian(X * 1000 - M5.at[0] + M5.from[0], Z * 1000 - M5.at[1] + M5.from[1], c) : null;
      if (y5 !== null) { y = y5; lv = y < SEA ? SEA : DRY; old = DRY; who[k] = 5; }
    } else who[k] = 1;
    if (!lie) { h[k] = y; w[k] = lv > y ? lv : DRY; continue; }
    if (w[k] > -9e3 || dm > 0 && X > 46) T[k] = 0;
    if (w[k] > -9e3) { // the light has a longer way here than in the picture
      if (sea && who[k] !== 5) c.set(cw); const m = lv - y - (old > -9e3 ? max(0, old - bh) : 0);
      if (m > 0) for (let t = 0; t < 3; t++) c[t] = lerp(back[t], c[t] * (old > -9e3 ? 1 : .5), exp(-eat[t] * m * 2.6)); c[3] = c[4] = 0;
      // Beyond the squares all water follows one rule, sand near the shore and dark further out: next to a square, where a photograph shows water, that fades into it
      if (dm > 0) {
        let near = 0; for (let b = -8; b <= 8; b += 4) for (let a = -8; a <= 8; a += 4) if (w[mod(j + b, NZ) * NX + mod(i + a, NX)] < -9e3) near += .04;
        const own = sea ? smooth(700, 100, dm + 500 * fbm(X, Z, 3, 371, 3)) : 0, sand = .5 * smooth(0, .5, near);
        for (let t = 0; t < 3; t++) c[t] = lerp(lerp(back[t], [.15, .14, .095][t], sand), c[t], own);
      }
      const deep = smooth(5, 14, lv - y) * smooth(0, 1500, dm), g = (hash(i, j, 9) - .5) / 330; for (let t = 0; t < 3; t++) c[t] = lerp(c[t], back[t], deep) + g * sqrt(c[t]);
      // and a trace of grain, or one would see the steps between 256 shades
    }
    for (let t = 0; t < 5; t++) C[k * 5 + t] = t < 3 ? byte(c[t]) : round(255 * clamp(c[t]));
  } }
  // between the lands no islet and no pond is so small that one would see the squares it is made of: it becomes what lies round it
  const seen = new Uint8Array(N), l = new Int32Array(N), wet = k => w[k] > -9e3;
  for (let k = 0; k < N; k++) if (!seen[k]) {
    const v = wet(k); let m = 1, own = 0, o = 0; l[0] = k; seen[k] = 1;
    for (let a = 0; a < m; a++) {
      const c = l[a], i = c % NX, j = c / NX | 0; own ||= who[c];
      for (const e of [j * NX + mod(i + 1, NX), j * NX + mod(i - 1, NX), mod(j + 1, NZ) * NX + i, mod(j - 1, NZ) * NX + i]) if (wet(e) !== v) o = e; else if (!seen[e]) { seen[e] = 1; l[m++] = e; }
    }
    if (!own && m * R * R < 8e3) for (let a = 0; a < m; a++) { const c = l[a]; h[c] = v ? w[c] + .5 : w[o] - 1.5; w[c] = v ? DRY : w[o]; C.copyWithin(c * 5, o * 5, o * 5 + 5); }
  }
  // a lake is held by its shore
  const r = round(400 / R);
  for (let k = 0; k < N; k++) if (w[k] > SEA + .5 && !who[k]) { const i = k % NX,
    j = k / NX | 0; let low = false; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const q = mod(j + b, NZ) * NX + mod(i + a, NX); low ||= w[q] < -9e3 && h[q] < w[k] + .3; }
    if (low) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
      const q = mod(j + b, NZ) * NX + mod(i + a, NX), y = w[k] + .5 - .32 * R * hypot(a, b); if (!who[q] && w[q] < -9e3 && h[q] < y) h[q] = y;
    }
    }
  log('one world'); return { land: land.map(({ id, ways, homes }) => ({ id, ways, homes })), h, w, C, T, town, who };
}

// roads, rails and single houses, which the ground of a land knows nothing of, as the eye finds them from afar: strips as wide as they are, and specks
async function roads(M) {
  const on = (id, x, z) => { const { at, from } = PLACE[id]; return [(x - from[0] + at[0]) / R, (z - from[1] + at[1]) / R]; };
  for (const [road, c] of [[true, [.150, .142, .128]], [false, [.105, .088, .072]]]) {
    const d = [];
    for (const { id, ways } of M.land) for (const y of ways) {
      if ((y.kind === 'road') !== road) continue;
      const run = y.p.map(([x, z, k], i) => k === 2 ? '' : (i && y.p[i - 1][2] !== 2 ? 'L' : 'M') + on(id, x, z).map(v => v.toFixed(2)).join(' ')); // 2: in a tunnel
      d.push(`<path stroke-width="${((y.w + 2) / R).toFixed(2)}" d="${run.join('')}"/>`);
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${NX}" height="${NZ}"><rect width="100%" height="100%"/><g fill="none" stroke="#fff" stroke-linejoin="round">${d.join('')}</g></svg>`;
    const { data, info } = await sharp(Buffer.from(svg), { unlimited: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    for (let k = 0; k < N; k++) spot(M, k, c, data[k * info.channels] / 255 * .85);
  }
  for (const { id, homes } of M.land) {
    const all = [...homes]; for (const v of GEO[id].villages) for (let i = 0; i < v.n; i++) { const a = i * 2.4, q = sqrt((i + .5) / v.n) * 150; all.push([v.x + cos(a) * q, v.z + sin(a) * q]); }
    all.forEach(([x, z], i) => { const [u, v] = on(id, x, z), f = .6 + .8 * hash(i, 2, 3); spot(M, mod(floor(v), NZ) * NX + mod(floor(u), NX), TILE[id].map(c => c * f), min(1, 130 / R / R)); });
  }
}
const TILE = { valdorne: [.16, .085, .06], ravipura: [.33, .24, .17], carillon: [.11, .10, .095], hanlu: [.24, .21, .19] };
// covers a share of a point with a colour; nothing grows there, and no rock
const spot = ({ C, w }, k, c, a) => { if (!(a > .02) || w[k] > -9e3) return; for (let t = 0; t < 5; t++) C[k * 5 + t] = t < 3 ? byte(lerp(lin[C[k * 5 + t]], c[t], a)) : C[k * 5 + t] * (1 - a); };

// what stands out from afar and is no house: the bridges and the Lampkeeper. x, z, foot, top, width, depth, turn (metres of the land)
const TALL = {
  meridian: [...BRIDGES.flatMap(o => [[(o.x0 + o.x1) / 2, o.z, o.y - 4, o.y + 3, o.x1 - o.x0, 26, 0], ...[o.t0, o.t1].flatMap(x => [-11, 11].map(e => [x, o.z + e, -8, o.top, 9, 7, 0]))]),
    [ISLET.x, ISLET.z, 0, 12, 26, 26, 0], [ISLET.x, ISLET.z, 12, 35, 20, 20, 0], [ISLET.x, ISLET.z, 35, 67, 9, 9, 0]],
  hanlu: [[-2026, 1955, 30, 36, 820, 18, 2.234], ...[[-1884, 1773], [-2167, 2135]].flatMap(([x, z]) => [-1, 1].map(e => [x + e * 5 * .788, z + e * 5 * .615, -14, 152, 5, 6, 2.234]))],
};
// ---- the five cities, built like the game builds them: their roofs in the picture, boxes for what stands there, lamps
// A box: x, z (metres in the world), foot (200 m added, 5 cm steps), width, depth (25 cm), height (6.25 cm), the angle of its width (high byte, half a turn)
// with how much of the wall is window (low byte, 128: a wall of glass), and the colour of its walls (5 6 5 bits, square root of the light). A lamp is a box without width: its depth is its brightness.
// A lamp with a height is the glow in the air over a town: where the others have the angle it has half its breadth in metres
const box = (B, x, z, y, w, d, h, a, win, c) =>
  B.push(...[mod(round(x), W), mod(round(z), H), (y + 200) * 20, w * 4, d * 4, h * 16, (floor(mod(a, Math.PI) / Math.PI * 255.99) << 8) + win, pack(c)].map(v => clamp(round(v), 0, 65535)));
const pack = c => { const [r, g, b] = c.map(v => sqrt(clamp(v))); return (round(r * 31) << 11) + (round(g * 63) << 5) + round(b * 31); };
const ROOF = { meridian: [.12, .112, .102], carillon: [.082, .072, .068], valdorne: [.13, .075, .055], hanlu: [.17, .175, .17], ravipura: [.30, .21, .14] };
const WARM = [[1, .56, .22], [1, .66, .34], [1, .78, .52], [.86, .90, 1]]; // lamps: sodium, two warm whites, cold white
async function cities(M) {
  // the lands' code asks the page for its files: here it gets them from the folder
  globalThis.document = { getElementById: () => null, baseURI: 'http://127.0.0.1/' }; globalThis.fetch = async u => new Response(fs.readFileSync('assets/' + String(u).split('assets/')[1]));
  const { Land } = await import('../src/world/lands/land.js'), { landPlan } = await import('../src/world/lands/cityplan.js'), { LandCity } = await import('../src/world/lands/landcity.js'),
    { marksOf } = await import('../src/world/lands/marks.js');
  const { City, L: NAMES } = await import('../src/world/city.js'), { MATERIALS } = await import('../src/world/lands/index.js'), wall = [];
  for (const n of [...Object.keys(NAMES), ...MATERIALS]) {
    const f = `assets/${n}_c.webp`, s = fs.existsSync(f) ? await sharp(f).resize(64, 64).removeAlpha().raw().toBuffer() : null;
    wall.push([0, 1, 2].map(t => { let v = 0; if (s) for (let k = 0; k < 4096; k++) v += lin[s[k * 3 + t]] / 4096; return s ? v : .3; }));
  }
  const out = { big: [], small: [] }; M.light = new Float32Array(N);
  for (const id of ['meridian', ...LANDS]) {
    const L = M.land.find(l => l.id === id), { at, from } = PLACE[id], X = x => x - from[0] + at[0], Z = z => z - from[1] + at[1],
      K = (x, z) => mod(floor(Z(z) / R), NZ) * NX + mod(floor(X(x) / R), NX),
      city = L ? Object.assign(new LandCity(landPlan(id, await new Land(id).load())), { marks: marksOf(id) }) : new City(makePlan());
    // every part of a house remembers the wall it was given
    let last = 0, main = 0; const { rec, tier, prism } = city; city.rec = function (o) { return last = rec.call(this, o); };
    city.tier = function (p, a, b, r, o) { last = r; main++; const q = tier.call(this, p, a, b, r, o); main--; return q; };
    city.prism = function (...a) { return Object.assign(prism.apply(this, a), { rc: last, main }); };
    city.build();
    const tone = r => {
      const q = city.recs[r], t = q[6], m = wall[q[4]] ?? [.3, .3, .3]; return [16, 8, 0].map((s, e) => m[e] * ((t >> s & 255) / 255) ** 2);
    }, glass = r => { const q = city.recs[r]; return q[2] === 2 || q[2] === 3 ? 128 + 90 : clamp(round(q[8] * q[9] * 127), 0, 127); };
    const cells = new Map(), B = [], S = [], parts = city.b.map(() => []); for (const p of city.prisms) if (p.b >= 0) parts[p.b].push(p);
    const fit = p => { // the box round an outline, turned like its longest side and as large as the outline is
      let l = 0, ux = 1, uz = 0, area = 0;
      p.forEach(([x, z], i) => { const [a, c] = p[(i + 1) % p.length], d = hypot(a - x, c - z); area += x * c - a * z; if (d > l) { l = d; ux = (a - x) / d; uz = (c - z) / d; } });
      const U = p.map(([x, z]) => x * ux + z * uz), V = p.map(([x, z]) => z * ux - x * uz), u0 = min(...U), u1 = max(...U), v0 = min(...V), v1 = max(...V), u = (u0 + u1) / 2, v = (v0 + v1) / 2,
        s = sqrt(clamp(abs(area) / 2 / max(1, (u1 - u0) * (v1 - v0)), .3, 1));
      return { x: u * ux - v * uz, z: u * uz + v * ux, w: (u1 - u0) * s, d: (v1 - v0) * s, a: Math.atan2(uz, ux), area: abs(area) / 2, ux, uz, u0, u1, v0, v1 };
    };
    const list = []; for (const [n, b] of city.b.entries()) {
      const o = Object.assign(fit(b.p), { b, n, h: b.h }); if (!(o.area > 12) || !(o.h > 2)) continue; list.push(o); const q = parts[n].find(p => p.main) ?? parts[n][0];
      o.c = q ? tone(q.rc) : [.2, .19, .17]; o.g = q ? glass(q.rc) : 30;
      for (const C of [40, 110]) {
        const k = C * 1e8 + floor(o.x / C + 5e3) * 1e4 + floor(o.z / C + 5e3), t = cells.get(k) ?? { C, x: 0, z: 0, h: 0, area: 0, a: o.a, c: [0, 0, 0], g: 0, r: 0 }; t.x += o.x * o.area;
        t.z += o.z * o.area; t.h += o.h * o.area; t.area += o.area; t.g += o.g % 128 * o.area; o.c.forEach((v, e) => { t.c[e] += v * o.area; }); if (o.area > t.r) { t.r = o.area; t.a = o.a; }
        cells.set(k, t); o['k' + C] = t;
      }
      // its roof in the picture
      const f = .72 + .7 * hash(n, 3, 7), roof = o.h > 45 ? [.16, .16, .16] : ROOF[id];
      for (let u = o.u0 + R / 4; u < o.u1; u += R / 2) for (let v = o.v0 + R / 4; v < o.v1; v += R / 2) {
        const x = u * o.ux - v * o.uz, z = u * o.uz + v * o.ux;
        if (inside(b.p, x, z)) {
          const k = K(x, z); if (M.town[k] < 5) for (let t = 0; t < 3; t++) M.C[k * 5 + t] = byte(lerp(lin[M.C[k * 5 + t]], (roof[t] * .75 + o.c[t] * .25) * f, M.town[k] ? .4 : .7));
          M.C[k * 5 + 3] *= .4; M.C[k * 5 + 4] *= .3; M.town[k]++;
        }
      }
    }
    // whatever stands higher than its surroundings, one by one and with its steps; the rest in heaps of 40 metres, for phones of 110
    const rank = list.map(o => [(o.h - o.k110.h / o.k110.area * .85 - 6) * sqrt(min(o.area, 900)) + max(0, o.h - 45) * 20, o]).filter(([v]) => v > 40)
      .sort((a, b) => b[0] - a[0]).slice(0, 3600).map(v => v[1]);
    for (const [n, o] of rank.entries()) {
      const p = parts[o.n].filter(p => p.y1 - p.y0 >= 3 && !p.soft).map(p => ({ ...fit(p.poly), p })).filter(q => min(q.w, q.d) >= 3.5)
        .sort((a, b) => (b.p.y1 - b.p.y0) * b.area - (a.p.y1 - a.p.y0) * a.area);
      const put = (T, l) => { // where the part below was left out, a part reaches down to the next one, the lowest into the ground
        for (const q of l) {
          const y = q.p.y0 <= 4 ? -6 : min(q.p.y0, max(-6, ...l.filter(p => p.p.y0 < q.p.y0).map(p => p.p.y1))); box(T, X(q.x), Z(q.z), y, q.w, q.d, q.p.y1 - y, q.a, glass(q.p.rc), tone(q.p.rc));
        }
      };
      if (!p.length) p.push({ ...o, p: { y0: 0, y1: o.h, rc: 0 } }); put(B, p.slice(0, 6)); if (n < 700) put(S, p.slice(0, 2));
      for (const k of n < 700 ? [o.k40, o.k110] : [o.k40]) {
        k.area -= o.area; k.h -= o.h * o.area; k.x -= o.x * o.area; k.z -= o.z * o.area; k.g -= o.g % 128 * o.area; o.c.forEach((v, e) => { k.c[e] -= v * o.area; });
      }
    }
    for (const c of cells.values()) if (c.area > c.C * c.C * .05) {
      const s = min(c.C * .94, sqrt(c.area) * 1.1), y = c.h / c.area;
      box(c.C === 40 ? B : S, X(c.x / c.area), Z(c.z / c.area), -6, s, s, y * .95 + 6, c.a, round(c.g / c.area), c.c.map(v => v / c.area));
    }
    for (const [x, z, y0, y1, w, d, a] of TALL[id] ?? []) for (const T of [B, S]) box(T, X(x), Z(z), y0, w, d, y1 - y0, a, 0, [.36, .37, .36]);
    // lamps: along the streets, a little above the roofs so that they are seen from afar, at the houses in the country, and red ones on the towers
    const lamp = [], Y = (x, z) => { const k = K(x, z); return max(M.h[k], M.w[k]); }; let far = 0;
    for (const r of city.plan.roads) for (let s = 12 + (far++ % 5) * 5, n = 0; s < r.l; s += 36, n++) {
      const e = (n & 1 ? 1 : -1) * (r.w / 2 - .6), x = r.ax + r.ux * s - r.uz * e, z = r.az + r.uz * s + r.ux * e, q = cells.get(40 * 1e8 + floor(x / 40 + 5e3) * 1e4 + floor(z / 40 + 5e3)),
        v = hash(far, 5, 1);
      lamp.push([x, max(Y(x, z) + 8, q?.area > 80 ? q.h / q.area + 1 : 0), z, (r.w > 16 ? 1.25 : r.w > 9 ? 1 : .6) * (.75 + .5 * hash(n, far, 2)),
        WARM[r.w > 16 ? v > .7 ? 2 : 1 : v > .92 ? 3 : v > .5 ? 1 : 0]]);
    }
    const town = lamp.length, red = [];
    for (const o of rank.toSorted((a, b) => b.h - a.h)) if (o.h > 90 && min(o.w, o.d) > 8 && red.every(p => hypot(p.x - o.x, p.z - o.z) > 330)) {
      red.push(o); lamp.push([o.x, o.h + 3, o.z, 1.1, [1, .03, .015]]);
    }
    if (L) {
      for (const [x, z] of L.homes) if (hash(x | 0, z | 0, 1) > .5) lamp.push([x, Y(x, z) + 5, z, .35 + .5 * hash(z | 0, x | 0, 6), WARM[1 + (hash(x | 0, 9, z | 0) * 2 | 0)]]);
      for (const v of GEO[id].villages) for (let i = 0; i < v.n * 2; i++) {
        const a = i * 2.4, q = sqrt((i + .5) / v.n / 2) * 170, x = v.x + cos(a) * q, z = v.z + sin(a) * q; lamp.push([x, Y(x, z) + 6, z, .5 + .5 * hash(i, 3, 3), WARM[1]]);
      }
    }
    else for (const q of ISLES) for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = sqrt((i + .5) / 14) * (q.x1 - q.x0) * .3, x = q.x + cos(a) * r, z = q.z + sin(a) * r; if (q.at(x, z) > 0) lamp.push([x, q.at(x, z) + 5, z, .5, WARM[1]]);
    }
    const share = max(1, town / 9000);
    lamp.forEach(([x, y, z, l, c], n) => {
      M.light[K(x, z)] += l * R; const d = min(255, l * 128) / 4, v = hash(n, 7, 4) * share;
      if (n >= town || v < 1) box(B, X(x), Z(z), y, 0, d, 0, 0, 0, c);
      if (n >= town ? n % 2 < 1 || c[1] < .1 : v < .27) box(S, X(x), Z(z), y, 0, d * 1.6, 0, 0, 0, c);
    });
    { // the glow in the air
      const l = lamp.slice(0, town), m = e => l.reduce((v, p) => v + p[e], 0) / l.length, x = m(0), z = m(2), r = sqrt(l.reduce((v, p) => v + (p[0] - x) ** 2 + (p[2] - z) ** 2, 0) / l.length);
      for (const T of [B, S]) T.push(mod(round(X(x)), W), mod(round(Z(z)), H), 240 * 20, 0, 128, 800 * 16, round(r * 1.41 + 1300), pack([1, .60, .30]));
    }
    const some = (A, big) => { let n = 0; for (let k = 3; k < A.length; k += 8) n += A[k] > 0 === big ? 1 : 0; return n; };
    log(' ', id, city.b.length, 'buildings,', rank.length, 'one by one; boxes', some(B, true), 'lamps', some(B, false), '; phones', some(S, true), some(S, false)); out.big.push(Uint16Array.from(B));
    out.small.push(Uint16Array.from(S));
  }
  return out;
}

// ---- what the game loads to show the world beyond the present land
async function files(M, boxes) {
  const q = Buffer.alloc(N * 3), raw = { raw: { width: NX, height: NZ, channels: 3 } }; for (let k = 0; k < N; k++) for (let e = 0; e < 3; e++) q[k * 3 + e] = min(248, M.C[k * 5 + e]);
  for (const [f, s, Q] of [['world_c', 4096, 92], ['world_cs', 2048, 84]]) await sharp(q, raw).resize(s, s, { fit: 'fill' }).webp({ quality: Q, effort: 6 }).toFile(`${DIR}/${f}.webp`);
  // woods; bare rock (above 128) or farmland (below), which are never in the same place; how bright the ground is at night
  const g = NX / 2, m = NZ / 2, l = Buffer.alloc(g * m);
  for (let j = 0; j < m; j++) for (let i = 0; i < g; i++) {
    const k = j * 2 * NX + i * 2; l[j * g + i] = round(255 * clamp((M.light[k] + M.light[k + 1] + M.light[k + NX] + M.light[k + NX + 1]) * .06));
  }
  const glow = await sharp(l, { raw: { width: g, height: m, channels: 1 } }).blur(28 / R).resize(NX, NZ).toColourspace('b-w').raw().toBuffer();
  for (let k = 0; k < N; k++) { q[k * 3] = M.C[k * 5 + 3]; q[k * 3 + 1] = 128 + M.C[k * 5 + 4] / 2 - M.T[k] / 2; q[k * 3 + 2] = glow[k]; }
  await sharp(q, raw).resize(1536, 1024, { fit: 'fill' }).webp({ quality: 84, effort: 6 }).toFile(DIR + '/world_m.webp');
  // heights of what is to be seen, ground or water, as the error of a guess from three neighbours; one bit for each point that is water
  for (const [f, n, step, B] of [['world', 3072, .25, boxes.big], ['world_s', 1536, .5, boxes.small]]) {
    const s = NX / n, m = NZ / s, Q = new Int32Array(n * m), hi = Buffer.alloc(n * m), lo = Buffer.alloc(n * m), wet = Buffer.alloc(n * m / 8); let deep = 1e9;
    for (let k = 0; k < N; k++) deep = min(deep, max(M.h[k], M.w[k])); deep = floor(deep);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      let y = 0, t = 0, l = 0; // l: the water alone. Where most of a point is water, it is as high as the water, whatever stands beside it
      for (let b = 0; b < s; b++) for (let a = 0; a < s; a++) { const k = (j * s + b) * NX + i * s + a, v = M.w[k] > -9e3; y += v ? M.w[k] : M.h[k]; if (v) { l += M.w[k]; t++; } }
      const k = j * n + i, on = t * 2 > s * s; Q[k] = round(((on ? l / t : y / s / s) - deep) / step); if (on) wet[k >> 3] |= 1 << (k & 7);
      const p = (i ? Q[k - 1] : 0) + (j ? Q[k - n] : 0) - (i && j ? Q[k - n - 1] : 0), e = Q[k] - p, z = (e << 1 ^ e >> 31) & 65535; hi[k] = z >> 8; lo[k] = z & 255;
    }
    let head = JSON.stringify({ w: n, h: m, lo: deep, step, boxes: B.map(b => b.length / 8) }); head = head.padEnd(ceil((head.length + 4) / 4) * 4 - 4); const len = Buffer.alloc(4);
    len.writeUInt32LE(head.length);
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
  const area = (id, l, c) => S.push(`<path fill="${c}" d="${l.map(p => 'M' + P(id, p) + 'Z').join('')}"/>`);
  const line = (id, p, c, w, dash = '') =>
    S.push(`<path fill="none" stroke="${c}" stroke-width="${(w / R).toFixed(2)}" stroke-linejoin="round" ${dash && `stroke-dasharray="${dash}"`} d="M${P(id, p)}"/>`);
  for (const L of M.land) {
    const G = GEO[L.id]; area(L.id, G.site, '#212b33');
    for (const v of G.villages) for (let i = 0; i < v.n; i++) {
      const a = i * 2.4, q = sqrt((i + .5) / v.n) * 150, x = v.x + cos(a) * q, z = v.z + sin(a) * q; area(L.id, [[[x - 9, z - 9], [x + 9, z - 9], [x + 9, z + 9], [x - 9, z + 9]]], '#33414c');
    }
    for (const y of L.ways) line(L.id, y.p, y.kind === 'road' ? '#77858d' : '#c9b48a', y.kind === 'road' ? 24 : 18, y.kind === 'road' ? '' : `${47 / R} ${28 / R}`);
  }
  const plan = makePlan(7), lump = (a, b, c, d) => Array.from({ length: 24 }, (_, i) => [a + cos(i * .2618) * c, b + sin(i * .2618) * d]);
  area('meridian', plan.blocks.map(b => b.poly), '#26313a'); area('meridian', [[[PARK.x0, PARK.z0], [PARK.x1, PARK.z0], [PARK.x1, PARK.z1], [PARK.x0, PARK.z1]]], '#20352b');
  area('meridian', LAKE.map(([a, b, c, d]) => lump(a, b, c, d)), '#0d161b');
  const all = await sharp(D, { raw: { width: NX, height: NZ,
    channels: 3 } }).composite([{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${NX}" height="${NZ}">${S.join('')}</svg>`) }]).raw().toBuffer({ resolveWithObject: true });
  await sharp(all.data, { raw: all.info }).resize(3072, 2048).webp({ quality: 84, effort: 6 }).toFile(DIR + '/world.webp');
}

if (process.argv[2] === 'wide') { for (const id of process.argv[3] ? [process.argv[3]] : LANDS) await dress(await around(await readLand(id))); process.exit(); }
const M = await build(); await chart(M); await roads(M); await files(M, await cities(M));
log(['world.bin', 'world_s.bin', 'world_c.webp', 'world_cs.webp', 'world_m.webp', 'world.webp'].map(f => `${f} ${fs.statSync(`${DIR}/${f}`).size / 1024 | 0} KB`).join(', '));
