// Four clouds as pictures, for the borders between the lands (src/game/bank.js, src/ui/veil.js):   node tools/build-clouds.mjs [pixels of one cloud, 512] [file]
// Each is a heap of billows in a cube of cells: how dense the air is there, how much sun comes through the rest of the cloud, how much sky can be seen. Then one ray is followed per pixel.
// -> assets/clouds.webp, two by two. Red: what the sun lights that stands to the upper left behind the onlooker, green: what the sky lights, blue: what shines through when the sun is behind the cloud,
// each as the square root of the brightness; alpha: how much is hidden
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import sharp from 'sharp';

const { min, max, floor, hypot, sqrt, exp, sin, cos, round } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
// balls: x, y, z, radius. base: below it nothing. bump: how far the billows of each size stand out. rag: how much the edge is torn. thick: how much light is lost on the way through
const KINDS = [
  { balls: [[0, -.1, 0, .40], [-.36, -.2, .05, .29], [.38, -.2, 0, .31], [.12, .18, .06, .29], [-.16, .14, -.1, .27], [.6, -.29, 0, .2], [-.62, -.3, 0, .19], [.26, .02, .3, .24], [-.2, -.12, .33, .27], [.02, .36, 0, .2]], base: -.4, bump: [.2, .1, .05, .022], rag: .09, thick: 26 },
  { balls: [[0, 0, 0, .42], [.12, .33, .02, .28], [-.24, .2, .1, .28], [.31, .08, .1, .27], [-.02, -.32, .04, .33], [-.33, -.12, .02, .28], [.28, -.26, .08, .27], [-.06, .1, .38, .25], [.02, .55, 0, .17]], bump: [.21, .11, .055, .024], rag: .1, thick: 24 },
  { balls: [[-.66, -.05, 0, .19], [-.44, .04, .04, .25], [-.18, -.02, 0, .29], [.1, .08, .06, .30], [.36, 0, .02, .27], [.6, -.06, 0, .21], [-.3, .16, -.05, .2], [.24, .24, 0, .2], [-.02, -.14, .2, .24], [.78, -.08, 0, .12]], base: -.3, bump: [.17, .09, .045, .02], rag: .13, thick: 22 },
  { balls: [[-.4, .06, 0, .3], [-.08, -.06, .05, .36], [.26, .08, 0, .34], [.52, -.04, 0, .24], [.05, .2, 0, .28], [-.6, -.04, 0, .18]], bump: [.17, .12, .08, .05], rag: .34, thick: 7 },
];
const SUN = [-.66, .62, .27], THROUGH = [-.18, .42, -.89];

// ---- one cloud
function cloud({ kind, size, seed }) {
  const { balls, base = -9, bump, rag, thick } = KINDS[kind], N = size >> 1, h = 2 / N, D = new Float32Array(N * N * N); let r = seed * 7919 + 17; const rnd = () => { r = Math.imul(r ^ r >>> 15, 1 | r); r ^= r + Math.imul(r ^ r >>> 7, 61 | r); return ((r ^ r >>> 14) >>> 0) / 4294967296; };
  const M = 32, F = Float32Array.from({ length: M ** 3 * 3 }, (_, i) => (r = i * 2654435761 ^ seed * 40503, rnd())), at = (i, j, k) => ((i & 31) * M + (j & 31)) * M + (k & 31);
  // distance to the nearest of many scattered points: turned round it makes billows with sharp creases between them
  const cells = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z); let b = 9; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (let d = -1; d < 2; d++) { const q = at(i + a, j + c, k + d) * 3, u = i + a + F[q] - x, v = j + c + F[q + 1] - y, w = k + d + F[q + 2] - z, l = u * u + v * v + w * w; if (l < b) b = l; } return sqrt(b); };
  const value = (x, y, z) => { const i = floor(x), j = floor(y), k = floor(z), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), g = (a, b, c) => F[at(i + a, j + b, k + c) * 3], l = (a, b, t) => a + (b - a) * t; return l(l(l(g(0, 0, 0), g(1, 0, 0), u), l(g(0, 1, 0), g(1, 1, 0), u), v), l(l(g(0, 0, 1), g(1, 0, 1), u), l(g(0, 1, 1), g(1, 1, 1), u), v), w); };
  const torn = (x, y, z) => value(x * 3.1, y * 3.1, z * 3.1) * .5 + value(x * 6.4, y * 6.4, z * 6.4) * .28 + value(x * 13, y * 13, z * 13) * .15 + value(x * 27, y * 27, z * 27) * .07 - .5;
  const reach = 1.4 * (bump[0] + bump[1] + bump[2]) + rag * 1.3, FR = [2.9, 6.1, 12.7, 26];
  // how far inside the cloud (below nothing) or outside of it
  const body = (x, y, z) => { let s = 0; for (const [a, b, c, q] of balls) s += exp(-9 * (hypot(x - a, y - b, z - c) - q)); let d = -Math.log(s) / 9; if (base > -2) d = max(d, base - y + .05 * (value(x * 4, 1, z * 4) - .5)); return d; };
  const depth = (x, y, z, fine) => { let d = body(x, y, z); if (d > reach || d < -reach) return d; const warp = .06 * (value(x * 5 + 9, y * 5, z * 5) - .5); x += warp; z -= warp; const m = smooth(.28, .74, value(x * 2.3 + 5, y * 2.3 + 2, z * 2.3)), big = [.95, .6 + .75 * m, .55 + .85 * m, .5 + 1.1 * m]; /* smooth in one place, curly in another */ for (let k = 0; k < (fine ? 4 : 3); k++) d += bump[k] * big[k] * (cells(x * FR[k] + 3.7 * k, y * FR[k] + 1.3 * k, z * FR[k]) * 1.25 - .62); return d + rag * torn(x, y, z) * (2.6 - 2.0 * m); };
  const edge = .035 + rag * .22, dense = d => smooth(.004, -edge, d) + .05 * smooth(.07 + rag * .2, -.02, d); // a thin veil round everything
  for (let i = 0, o = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++, o++) { const x = (i + .5) * h - 1, y = (j + .5) * h - 1, z = (k + .5) * h - 1; if (x * x + y * y + z * z < .98) D[o] = dense(depth(x, y, z)); }
  const get = (x, y, z) => { const i = (x + 1) / h | 0, j = (y + 1) / h | 0, k = (z + 1) / h | 0; return i < 0 || j < 0 || k < 0 || i >= N || j >= N || k >= N ? 0 : D[(i * N + j) * N + k]; };
  // what is in the way from a cell towards a light. The longer the way, the longer the strides
  const way = (x, y, z, [a, b, c], n) => { let t = 0, l = h * 1.5, s = 0; for (let i = 0; i < n; i++) { l += h * (1 + i * .16); if (x + a * l > 1 || x + a * l < -1 || y + b * l > 1 || y + b * l < -1 || z + c * l > 1 || z + c * l < -1) break; t += get(x + a * l, y + b * l, z + c * l) * h * (1 + i * .16); s = t * thick; if (s > 14) return s; } return s; };
  const unit = v => { const l = hypot(...v); return v.map(q => q / l); }, sun = unit(SUN), back = unit(THROUGH), UP = [[0, 1, 0], [.8, .6, 0], [-.8, .6, 0], [0, .6, .8], [0, .6, -.8], [0, 0, 1], [0, -1, 0]].map(unit), LOOK = [.24, .17, .17, .17, .06, .11, .08];
  // light that was scattered often comes out again: nothing in a cloud is black
  const lit = t => exp(-t) * .45 + .55 / (1 + .16 * t), H = N >> 1, L = new Float32Array(N * N * N), B = new Float32Array(N * N * N), S = new Float32Array(H * H * H);
  for (let i = 0, o = 0; i < N; i++) for (let j = 0; j < N; j++) for (let k = 0; k < N; k++, o++) if (D[o] > .002) { const x = (i + .5) * h - 1, y = (j + .5) * h - 1, z = (k + .5) * h - 1, e = 1 - exp(-D[o] * thick * .25); L[o] = lit(way(x, y, z, sun, 30)) * (.62 + .6 * e); B[o] = way(x, y, z, back, 34); B[o] = exp(-B[o] * .5) * .8 + .2 / (1 + .3 * B[o]); }
  for (let i = 0, o = 0; i < H; i++) for (let j = 0; j < H; j++) for (let k = 0; k < H; k++, o++) { const x = (i + .5) * 2 * h - 1, y = (j + .5) * 2 * h - 1, z = (k + .5) * 2 * h - 1; if (x * x + y * y + z * z < 1) UP.forEach((u, q) => { S[o] += LOOK[q] / (1 + .42 * way(x, y, z, u, 18)); }); }
  const mix3 = (A, n, x, y, z) => { const q = 2 / n, X = clamp((x + 1) / q - .5, 0, n - 1.001), Y = clamp((y + 1) / q - .5, 0, n - 1.001), Z = clamp((z + 1) / q - .5, 0, n - 1.001), i = X | 0, j = Y | 0, k = Z | 0, u = X - i, v = Y - j, w = Z - k, o = (i * n + j) * n + k, a = n * n; return ((A[o] * (1 - w) + A[o + 1] * w) * (1 - v) + (A[o + n] * (1 - w) + A[o + n + 1] * w) * v) * (1 - u) + ((A[o + a] * (1 - w) + A[o + a + 1] * w) * (1 - v) + (A[o + a + n] * (1 - w) + A[o + a + n + 1] * w) * v) * u; };
  // one ray per pixel, from the front to the back
  const out = new Float32Array(size * size * 4), st = h * .8;
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    const x = (px + .5) / size * 2 - 1, y = 1 - (py + .5) / size * 2, e = x * x + y * y; if (e > .97) continue; let T = 1, a = 0, b = 0, c = 0; const l = sqrt(.98 - e);
    for (let z = l - st * (F[at(px, py, 7) * 3]); z > -l && T > .008; z -= st) {
      const q = mix3(D, N, x, y, z); if (q < .004) continue; const d = q > .04 && q < .97 ? dense(depth(x, y, z, true)) : q, t = 1 - exp(-d * thick * st); if (t <= 0) continue;
      a += T * t * mix3(L, N, x, y, z); b += T * t * mix3(S, H, x, y, z); c += T * t * mix3(B, N, x, y, z); T *= 1 - t;
    }
    const o = (py * size + px) * 4, A = 1 - T, rim = smooth(.97, .8, e); if (A > .001) { out[o] = a / A; out[o + 1] = b / A; out[o + 2] = c / A; } out[o + 3] = A * rim;
  }
  return out;
}

if (!isMainThread) { const o = cloud(workerData); parentPort.postMessage(o, [o.buffer]); }
else {
  const size = +(process.argv[2] ?? 512), file = process.argv[3] ?? 'assets/clouds.webp', W = size * 2, px = Buffer.alloc(W * W * 4), t0 = Date.now();
  const all = await Promise.all(KINDS.map((_, kind) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { kind, size, seed: kind + 3 } }); w.on('message', ok); w.on('error', no); })));
  // the brightest place of each of the three is white
  const top = [0, 1, 2].map(k => { const l = []; for (const o of all) for (let i = 0; i < o.length; i += 4 * 97) if (o[i + 3] > .5) l.push(o[i + k]); l.sort((a, b) => a - b); return l[floor(l.length * .998)]; }); console.log('brightest', top.map(v => v.toFixed(3)).join(' '));
  all.forEach((o, n) => {
    // where nothing is, the colour of the nearest cloud goes on: a smaller picture must not get dark rims
    const C = o; for (let pass = 0; pass < 24; pass++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; if (C[i] > 0) continue; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, j = (Y * size + X) * 4; if (X >= 0 && Y >= 0 && X < size && Y < size && C[j] > 0) { C[i] = C[j]; C[i + 1] = C[j + 1]; C[i + 2] = C[j + 2]; break; } } }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4, j = (((n >> 1) * size + y) * W + (n & 1) * size + x) * 4; for (let k = 0; k < 3; k++) px[j + k] = round(255 * sqrt(clamp(C[i + k] / top[k]))); px[j + 3] = round(255 * clamp(C[i + 3])); }
  });
  const info = await sharp(px, { raw: { width: W, height: W, channels: 4 } }).webp({ quality: 88, alphaQuality: 92, effort: 6, smartSubsample: true }).toFile(file);
  // how it looks: evening sun and blue sky on a dark ground
  if (process.argv[4]) { const v = Buffer.alloc(W * W * 3), sun = [1.0, .93, .82], sky = [.36, .47, .62], bg = [.16, .30, .52]; for (let i = 0; i < W * W; i++) { const [r, g, b, a] = [0, 1, 2, 3].map(k => px[i * 4 + k] / 255); for (let k = 0; k < 3; k++) { const c = (sun[k] * r * r * .95 + sky[k] * g * g * .55) * a + bg[k] * (1 - a); v[i * 3 + k] = round(255 * clamp(c) ** (1 / 2.2)); } } await sharp(v, { raw: { width: W, height: W, channels: 3 } }).jpeg({ quality: 90 }).toFile(process.argv[4]); }
  console.log(file, W + ' x ' + W, (info.size / 1024).toFixed(0) + ' KB', ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}
